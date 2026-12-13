package com.remoteinside.app

import java.net.URI
import java.net.URL
import java.security.MessageDigest
import java.util.Locale

data class AppSemver(
    val major: Int,
    val minor: Int,
    val patch: Int
) : Comparable<AppSemver> {
    val normalized: String
        get() = "$major.$minor.$patch"

    fun toVersionCode(): Long {
        return major.toLong() * 10000L + minor.toLong() * 100L + patch.toLong()
    }

    override fun compareTo(other: AppSemver): Int {
        if (major != other.major) return major.compareTo(other.major)
        if (minor != other.minor) return minor.compareTo(other.minor)
        return patch.compareTo(other.patch)
    }
}

data class ReleaseAssetInfo(
    val name: String,
    val downloadUrl: String,
    val sizeBytes: Long
)

enum class ReleaseCheckOutcome {
    UPDATE_AVAILABLE,
    UP_TO_DATE,
    IGNORED_RELEASE,
    INVALID_RELEASE
}

data class ReleaseSelectionResult(
    val outcome: ReleaseCheckOutcome,
    val targetVersion: String = "",
    val expectedVersionCode: Long = 0L,
    val assetName: String = "",
    val downloadUrl: String = "",
    val sizeBytes: Long = 0L,
    val errorCode: String = ""
)

data class UpdateRedirectDecision(
    val allowed: Boolean,
    val resolvedUrl: String = "",
    val errorCode: String = ""
)

data class ArchiveValidationResult(
    val valid: Boolean,
    val errorCode: String = ""
)

enum class PendingCleanupAction {
    NONE,
    CLEAR_RECORD_ONLY,
    KEEP_PENDING,
    DELETE_AND_CLEAR
}

object AppUpdatePolicy {
    const val GITHUB_OWNER = "lenamtest4-dot"
    const val GITHUB_REPO = "remote-inside"
    const val LATEST_RELEASE_API_URL =
        "https://api.github.com/repos/$GITHUB_OWNER/$GITHUB_REPO/releases/latest"
    const val RELEASES_PAGE_URL =
        "https://github.com/$GITHUB_OWNER/$GITHUB_REPO/releases"
    const val MAX_METADATA_BYTES = 1024 * 1024
    const val MAX_APK_BYTES = 64L * 1024L * 1024L
    const val MAX_REDIRECTS = 5

    private val SEMVER_RE = Regex("""^(\d+)\.(\d+)\.(\d+)$""")
    private val APK_FILENAME_RE = Regex("""^remote-inside-v(\d+\.\d+\.\d+)\.apk$""")
    private val SHA256_HEX_RE = Regex("""^[0-9a-f]{64}$""")
    private val REDIRECT_STATUS_CODES = setOf(301, 302, 303, 307, 308)
    private val TRUSTED_METADATA_HOSTS = setOf("api.github.com", "github.com")
    private val TRUSTED_DOWNLOAD_HOSTS = setOf(
        "github.com",
        "release-assets.githubusercontent.com",
        "objects.githubusercontent.com",
        "github-releases.githubusercontent.com"
    )

    fun parseSemver(raw: String?): AppSemver? {
        val trimmed = raw?.trim().orEmpty()
        if (trimmed.isEmpty()) return null
        val clean = if (trimmed.startsWith("v", ignoreCase = true)) {
            trimmed.substring(1)
        } else {
            trimmed
        }
        val match = SEMVER_RE.matchEntire(clean) ?: return null
        val major = match.groupValues[1].toIntOrNull() ?: return null
        val minor = match.groupValues[2].toIntOrNull() ?: return null
        val patch = match.groupValues[3].toIntOrNull() ?: return null
        if (major !in 0..200000 || minor !in 0..99 || patch !in 0..99) return null
        return AppSemver(major, minor, patch)
    }

    fun expectedApkAssetName(normalizedVersion: String): String {
        return "remote-inside-v$normalizedVersion.apk"
    }

    fun expectedReleaseAssetUrl(normalizedVersion: String): String {
        val assetName = expectedApkAssetName(normalizedVersion)
        return "https://github.com/$GITHUB_OWNER/$GITHUB_REPO/releases/download/v$normalizedVersion/$assetName"
    }

    fun parseVersionFromApkFileName(fileName: String?): AppSemver? {
        val match = APK_FILENAME_RE.matchEntire(fileName?.trim().orEmpty()) ?: return null
        return parseSemver(match.groupValues[1])
    }

    fun normalizeHost(rawHost: String?): String {
        return rawHost
            ?.trim()
            ?.trimEnd('.')
            ?.lowercase(Locale.US)
            .orEmpty()
    }

    private fun parseStrictDefaultHttpsUri(rawUrl: String?): URI? {
        val uri = runCatching { URI(rawUrl?.trim().orEmpty()) }.getOrNull() ?: return null
        if (!"https".equals(uri.scheme, ignoreCase = true)) return null
        if (uri.port != -1 && uri.port != 443) return null
        if (!uri.rawUserInfo.isNullOrEmpty()) return null
        if (normalizeHost(uri.host).isEmpty()) return null
        return uri
    }

    fun isTrustedMetadataUrl(rawUrl: String?): Boolean {
        val uri = parseStrictDefaultHttpsUri(rawUrl) ?: return false
        val host = normalizeHost(uri.host)
        if (!TRUSTED_METADATA_HOSTS.contains(host)) return false
        val path = uri.rawPath.orEmpty()
        return if (host == "api.github.com") {
            path.startsWith("/repos/$GITHUB_OWNER/$GITHUB_REPO/") ||
                path.startsWith("/repositories/")
        } else {
            path.startsWith("/$GITHUB_OWNER/$GITHUB_REPO/")
        }
    }

    fun isTrustedDownloadUrl(
        rawUrl: String?,
        isInitialAssetUrl: Boolean,
        expectedNormalizedVersion: String? = null
    ): Boolean {
        val uri = parseStrictDefaultHttpsUri(rawUrl) ?: return false
        val host = normalizeHost(uri.host)
        val path = uri.rawPath.orEmpty()
        if (isInitialAssetUrl) {
            if (host != "github.com") return false
            if (!uri.rawQuery.isNullOrEmpty() || !uri.rawFragment.isNullOrEmpty()) return false
            val expectedVer = expectedNormalizedVersion?.trim().orEmpty()
            return if (expectedVer.isNotEmpty()) {
                val expectedPath =
                    "/$GITHUB_OWNER/$GITHUB_REPO/releases/download/v$expectedVer/${expectedApkAssetName(expectedVer)}"
                path == expectedPath
            } else {
                path.startsWith("/$GITHUB_OWNER/$GITHUB_REPO/releases/download/")
            }
        }
        return TRUSTED_DOWNLOAD_HOSTS.contains(host)
    }

    fun evaluateUpdateRedirect(
        currentUrl: String,
        locationHeader: String?,
        statusCode: Int,
        isMetadataRequest: Boolean
    ): UpdateRedirectDecision {
        if (!REDIRECT_STATUS_CODES.contains(statusCode)) {
            return UpdateRedirectDecision(allowed = false, errorCode = "UNSUPPORTED_REDIRECT_STATUS")
        }
        val loc = locationHeader?.trim().orEmpty()
        if (loc.isEmpty()) {
            return UpdateRedirectDecision(allowed = false, errorCode = "INVALID_REDIRECT_LOCATION")
        }
        val resolved = runCatching { URL(URL(currentUrl), loc).toURI().normalize() }.getOrNull()
            ?: return UpdateRedirectDecision(allowed = false, errorCode = "INVALID_REDIRECT_LOCATION")
        if (!"https".equals(resolved.scheme, ignoreCase = true)) {
            return UpdateRedirectDecision(allowed = false, errorCode = "UNSUPPORTED_REDIRECT_SCHEME")
        }
        if (resolved.port != -1 && resolved.port != 443) {
            return UpdateRedirectDecision(allowed = false, errorCode = "UNSUPPORTED_REDIRECT_PORT")
        }
        if (!resolved.rawUserInfo.isNullOrEmpty()) {
            return UpdateRedirectDecision(allowed = false, errorCode = "REDIRECT_USERINFO_BLOCKED")
        }
        val resolvedStr = resolved.toString()
        val trusted = if (isMetadataRequest) {
            isTrustedMetadataUrl(resolvedStr)
        } else {
            isTrustedDownloadUrl(resolvedStr, isInitialAssetUrl = false)
        }
        if (!trusted) {
            return UpdateRedirectDecision(allowed = false, errorCode = "REDIRECT_HOST_BLOCKED")
        }
        return UpdateRedirectDecision(allowed = true, resolvedUrl = resolvedStr)
    }

    fun selectLatestReleaseUpdate(
        currentVersionName: String,
        tagName: String?,
        isDraft: Boolean,
        isPrerelease: Boolean,
        assets: List<ReleaseAssetInfo>
    ): ReleaseSelectionResult {
        val currentSemver = parseSemver(currentVersionName)
            ?: return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.INVALID_RELEASE,
                errorCode = "INVALID_CURRENT_VERSION"
            )
        if (isDraft || isPrerelease) {
            return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.IGNORED_RELEASE,
                errorCode = "UNSUPPORTED_PRERELEASE_OR_DRAFT"
            )
        }
        val releaseSemver = parseSemver(tagName)
            ?: return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.INVALID_RELEASE,
                errorCode = "INVALID_RELEASE_TAG"
            )
        if (releaseSemver <= currentSemver) {
            return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.UP_TO_DATE,
                targetVersion = releaseSemver.normalized,
                expectedVersionCode = releaseSemver.toVersionCode()
            )
        }
        val expectedAsset = expectedApkAssetName(releaseSemver.normalized)
        val matchedAsset = assets.firstOrNull { it.name == expectedAsset }
            ?: return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.INVALID_RELEASE,
                targetVersion = releaseSemver.normalized,
                expectedVersionCode = releaseSemver.toVersionCode(),
                assetName = expectedAsset,
                errorCode = "APK_ASSET_NOT_FOUND"
            )
        if (matchedAsset.sizeBytes <= 0L || matchedAsset.sizeBytes > MAX_APK_BYTES) {
            return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.INVALID_RELEASE,
                targetVersion = releaseSemver.normalized,
                expectedVersionCode = releaseSemver.toVersionCode(),
                assetName = expectedAsset,
                errorCode = "INVALID_APK_SIZE"
            )
        }
        if (!isTrustedDownloadUrl(
                matchedAsset.downloadUrl,
                isInitialAssetUrl = true,
                expectedNormalizedVersion = releaseSemver.normalized
            )
        ) {
            return ReleaseSelectionResult(
                outcome = ReleaseCheckOutcome.INVALID_RELEASE,
                targetVersion = releaseSemver.normalized,
                expectedVersionCode = releaseSemver.toVersionCode(),
                assetName = expectedAsset,
                errorCode = "UNTRUSTED_DOWNLOAD_URL"
            )
        }
        return ReleaseSelectionResult(
            outcome = ReleaseCheckOutcome.UPDATE_AVAILABLE,
            targetVersion = releaseSemver.normalized,
            expectedVersionCode = releaseSemver.toVersionCode(),
            assetName = expectedAsset,
            downloadUrl = matchedAsset.downloadUrl.trim(),
            sizeBytes = matchedAsset.sizeBytes
        )
    }

    fun sha256Hex(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        val sb = StringBuilder(digest.size * 2)
        for (b in digest) {
            sb.append(String.format(Locale.US, "%02x", b.toInt() and 0xff))
        }
        return sb.toString()
    }

    fun normalizeCertDigests(digests: Iterable<String>): Set<String> {
        val out = linkedSetOf<String>()
        for (raw in digests) {
            val clean = raw.trim().replace(":", "").replace(" ", "").lowercase(Locale.US)
            if (SHA256_HEX_RE.matches(clean)) {
                out.add(clean)
            }
        }
        return out
    }

    fun validateDownloadedArchive(
        expectedPackageName: String,
        installedVersionCode: Long,
        installedCertSha256s: Set<String>,
        expectedVersionName: String,
        archivePackageName: String?,
        archiveVersionCode: Long,
        archiveVersionName: String?,
        archiveCertSha256s: Set<String>
    ): ArchiveValidationResult {
        if (expectedPackageName.isBlank() || archivePackageName != expectedPackageName) {
            return ArchiveValidationResult(valid = false, errorCode = "PACKAGE_NAME_MISMATCH")
        }
        if (archiveVersionCode <= installedVersionCode) {
            return ArchiveValidationResult(valid = false, errorCode = "VERSION_CODE_NOT_NEWER")
        }
        val expectedSemver = parseSemver(expectedVersionName)
        val archiveSemver = parseSemver(archiveVersionName)
        if (expectedSemver == null || archiveSemver == null || archiveSemver != expectedSemver) {
            return ArchiveValidationResult(valid = false, errorCode = "VERSION_NAME_MISMATCH")
        }
        if (archiveVersionCode != expectedSemver.toVersionCode()) {
            return ArchiveValidationResult(valid = false, errorCode = "ARCHIVE_VERSION_CODE_MISMATCH")
        }
        val normInstalled = normalizeCertDigests(installedCertSha256s)
        if (normInstalled.isEmpty()) {
            return ArchiveValidationResult(valid = false, errorCode = "INSTALLED_SIGNING_INFO_MISSING")
        }
        val normArchive = normalizeCertDigests(archiveCertSha256s)
        if (normArchive.isEmpty()) {
            return ArchiveValidationResult(valid = false, errorCode = "ARCHIVE_SIGNING_INFO_MISSING")
        }
        if (normInstalled != normArchive) {
            return ArchiveValidationResult(valid = false, errorCode = "SIGNING_CERT_MISMATCH")
        }
        return ArchiveValidationResult(valid = true)
    }

    fun evaluatePendingCleanup(
        installedVersionCode: Long,
        pendingTargetVersionCode: Long,
        pendingFilePath: String?
    ): PendingCleanupAction {
        val hasPath = !pendingFilePath.isNullOrBlank()
        if (pendingTargetVersionCode <= 0L && !hasPath) {
            return PendingCleanupAction.NONE
        }
        if (!hasPath) {
            return PendingCleanupAction.CLEAR_RECORD_ONLY
        }
        if (pendingTargetVersionCode > 0L && installedVersionCode >= pendingTargetVersionCode) {
            return PendingCleanupAction.DELETE_AND_CLEAR
        }
        return PendingCleanupAction.KEEP_PENDING
    }

    fun evaluateCleanupPreferenceDisposition(
        fileExistedBeforeDelete: Boolean,
        deleteSucceeded: Boolean
    ): Boolean {
        return !fileExistedBeforeDelete || deleteSucceeded
    }

    fun shouldDeleteUpdateDirectoryEntry(
        fileName: String,
        isStagingTemp: Boolean,
        installedVersionCode: Long,
        activePendingFileName: String?,
        hasActiveDownloadSession: Boolean = false
    ): Boolean {
        if (isStagingTemp) return !hasActiveDownloadSession
        val lower = fileName.trim().lowercase(Locale.US)
        if (lower.isEmpty()) return false
        if (lower.endsWith(".download") || lower.endsWith(".part") || lower.endsWith(".tmp")) {
            return !hasActiveDownloadSession
        }
        val apkSemver = parseVersionFromApkFileName(fileName) ?: return true
        if (!activePendingFileName.isNullOrBlank() && fileName == activePendingFileName) {
            return false
        }
        if (apkSemver.toVersionCode() <= installedVersionCode) {
            return true
        }
        return true
    }
}
