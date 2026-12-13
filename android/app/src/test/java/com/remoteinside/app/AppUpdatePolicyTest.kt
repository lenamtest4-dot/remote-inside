package com.remoteinside.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AppUpdatePolicyTest {

    private val certA = "a".repeat(64)
    private val certB = "b".repeat(64)

    @Test
    fun parseSemverAcceptsValidTagsAndRejectsCollisionsOrPrereleases() {
        val v1 = AppUpdatePolicy.parseSemver("v0.18.2")
        assertNotNull(v1)
        assertEquals("0.18.2", v1!!.normalized)
        assertEquals(1802L, v1.toVersionCode())

        val v2 = AppUpdatePolicy.parseSemver("0.19.0")
        assertNotNull(v2)
        assertTrue(v2!! > v1)
        assertEquals(1900L, v2.toVersionCode())

        assertNull(AppUpdatePolicy.parseSemver("v0.18.2-beta.1"))
        assertNull(AppUpdatePolicy.parseSemver("0.18.100"))
        assertNull(AppUpdatePolicy.parseSemver("0.100.1"))
        assertNull(AppUpdatePolicy.parseSemver("0.18"))
        assertNull(AppUpdatePolicy.parseSemver("not-a-version"))
        assertNull(AppUpdatePolicy.parseSemver(""))
    }

    @Test
    fun selectLatestReleaseUpdateMatchesOnlyExactSignedReleaseApk() {
        val exactUrl =
            "https://github.com/lenamtest4-dot/remote-inside/releases/download/v0.18.2/remote-inside-v0.18.2.apk"
        val res = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = false,
            assets = listOf(
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2-debug.apk",
                    downloadUrl = "https://github.com/lenamtest4-dot/remote-inside/releases/download/v0.18.2/remote-inside-v0.18.2-debug.apk",
                    sizeBytes = 3_000_000L
                ),
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2-ios.ipa",
                    downloadUrl = "https://github.com/lenamtest4-dot/remote-inside/releases/download/v0.18.2/remote-inside-v0.18.2-ios.ipa",
                    sizeBytes = 500_000L
                ),
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2.apk",
                    downloadUrl = exactUrl,
                    sizeBytes = 2_900_000L
                )
            )
        )
        assertEquals(ReleaseCheckOutcome.UPDATE_AVAILABLE, res.outcome)
        assertEquals("0.18.2", res.targetVersion)
        assertEquals(1802L, res.expectedVersionCode)
        assertEquals("remote-inside-v0.18.2.apk", res.assetName)
        assertEquals(exactUrl, res.downloadUrl)
        assertEquals(2_900_000L, res.sizeBytes)
    }

    @Test
    fun selectLatestReleaseUpdateRejectsDebugOnlyDraftPrereleaseAndUntrustedUrls() {
        val debugOnly = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = false,
            assets = listOf(
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2-debug.apk",
                    downloadUrl = "https://github.com/lenamtest4-dot/remote-inside/releases/download/v0.18.2/remote-inside-v0.18.2-debug.apk",
                    sizeBytes = 2_900_000L
                )
            )
        )
        assertEquals(ReleaseCheckOutcome.INVALID_RELEASE, debugOnly.outcome)
        assertEquals("APK_ASSET_NOT_FOUND", debugOnly.errorCode)

        val prerelease = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = true,
            assets = emptyList()
        )
        assertEquals(ReleaseCheckOutcome.IGNORED_RELEASE, prerelease.outcome)

        val draft = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = true,
            isPrerelease = false,
            assets = emptyList()
        )
        assertEquals(ReleaseCheckOutcome.IGNORED_RELEASE, draft.outcome)

        val upToDate = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.2",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = false,
            assets = emptyList()
        )
        assertEquals(ReleaseCheckOutcome.UP_TO_DATE, upToDate.outcome)

        val evilUrl = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = false,
            assets = listOf(
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2.apk",
                    downloadUrl = "https://evil.example/remote-inside-v0.18.2.apk",
                    sizeBytes = 2_900_000L
                )
            )
        )
        assertEquals(ReleaseCheckOutcome.INVALID_RELEASE, evilUrl.outcome)
        assertEquals("UNTRUSTED_DOWNLOAD_URL", evilUrl.errorCode)

        val mismatchedPathUrl = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = false,
            assets = listOf(
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2.apk",
                    downloadUrl = "https://github.com/other-org/remote-inside/releases/download/v0.18.2/remote-inside-v0.18.2.apk",
                    sizeBytes = 2_900_000L
                )
            )
        )
        assertEquals(ReleaseCheckOutcome.INVALID_RELEASE, mismatchedPathUrl.outcome)
        assertEquals("UNTRUSTED_DOWNLOAD_URL", mismatchedPathUrl.errorCode)

        val oversized = AppUpdatePolicy.selectLatestReleaseUpdate(
            currentVersionName = "0.18.1",
            tagName = "v0.18.2",
            isDraft = false,
            isPrerelease = false,
            assets = listOf(
                ReleaseAssetInfo(
                    name = "remote-inside-v0.18.2.apk",
                    downloadUrl = AppUpdatePolicy.expectedReleaseAssetUrl("0.18.2"),
                    sizeBytes = AppUpdatePolicy.MAX_APK_BYTES + 1L
                )
            )
        )
        assertEquals(ReleaseCheckOutcome.INVALID_RELEASE, oversized.outcome)
        assertEquals("INVALID_APK_SIZE", oversized.errorCode)
    }

    @Test
    fun updateUrlAndRedirectTrustEnforcesHttpsDefaultPortAndTrustedHosts() {
        assertTrue(AppUpdatePolicy.isTrustedMetadataUrl(AppUpdatePolicy.LATEST_RELEASE_API_URL))
        assertFalse(AppUpdatePolicy.isTrustedMetadataUrl("http://api.github.com/repos/lenamtest4-dot/remote-inside/releases/latest"))
        assertFalse(AppUpdatePolicy.isTrustedMetadataUrl("https://api.github.com:8443/repos/lenamtest4-dot/remote-inside/releases/latest"))
        assertFalse(AppUpdatePolicy.isTrustedMetadataUrl("https://api.github.com/repos/other/repo/releases/latest"))

        val initialUrl = AppUpdatePolicy.expectedReleaseAssetUrl("0.18.2")
        val cdnRedirect = AppUpdatePolicy.evaluateUpdateRedirect(
            currentUrl = initialUrl,
            locationHeader = "https://release-assets.githubusercontent.com/github-production-release-asset/123?jwt=abc",
            statusCode = 302,
            isMetadataRequest = false
        )
        assertTrue(cdnRedirect.allowed)

        val objectsRedirect = AppUpdatePolicy.evaluateUpdateRedirect(
            currentUrl = initialUrl,
            locationHeader = "https://objects.githubusercontent.com/github-production-release-asset/123",
            statusCode = 302,
            isMetadataRequest = false
        )
        assertTrue(objectsRedirect.allowed)

        val httpDowngrade = AppUpdatePolicy.evaluateUpdateRedirect(
            currentUrl = initialUrl,
            locationHeader = "http://release-assets.githubusercontent.com/asset.apk",
            statusCode = 302,
            isMetadataRequest = false
        )
        assertFalse(httpDowngrade.allowed)
        assertEquals("UNSUPPORTED_REDIRECT_SCHEME", httpDowngrade.errorCode)

        val nonDefaultPort = AppUpdatePolicy.evaluateUpdateRedirect(
            currentUrl = initialUrl,
            locationHeader = "https://release-assets.githubusercontent.com:8443/asset.apk",
            statusCode = 302,
            isMetadataRequest = false
        )
        assertFalse(nonDefaultPort.allowed)
        assertEquals("UNSUPPORTED_REDIRECT_PORT", nonDefaultPort.errorCode)

        val userInfoRedirect = AppUpdatePolicy.evaluateUpdateRedirect(
            currentUrl = initialUrl,
            locationHeader = "https://token@github.com/lenamtest4-dot/remote-inside/releases/download/v0.18.2/remote-inside-v0.18.2.apk",
            statusCode = 302,
            isMetadataRequest = false
        )
        assertFalse(userInfoRedirect.allowed)
        assertEquals("REDIRECT_USERINFO_BLOCKED", userInfoRedirect.errorCode)

        val evilHost = AppUpdatePolicy.evaluateUpdateRedirect(
            currentUrl = initialUrl,
            locationHeader = "https://github.com.evil.example/remote-inside-v0.18.2.apk",
            statusCode = 302,
            isMetadataRequest = false
        )
        assertFalse(evilHost.allowed)
        assertEquals("REDIRECT_HOST_BLOCKED", evilHost.errorCode)
    }

    @Test
    fun archiveValidationChecksPackageVersionAndSigningCertificates() {
        val ok = AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = "com.remoteinside.app",
            installedVersionCode = 1801L,
            installedCertSha256s = setOf(certA),
            expectedVersionName = "0.18.2",
            archivePackageName = "com.remoteinside.app",
            archiveVersionCode = 1802L,
            archiveVersionName = "0.18.2",
            archiveCertSha256s = setOf(certA.uppercase())
        )
        assertTrue(ok.valid)

        val wrongPkg = AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = "com.remoteinside.app",
            installedVersionCode = 1801L,
            installedCertSha256s = setOf(certA),
            expectedVersionName = "0.18.2",
            archivePackageName = "com.evil.clone",
            archiveVersionCode = 1802L,
            archiveVersionName = "0.18.2",
            archiveCertSha256s = setOf(certA)
        )
        assertFalse(wrongPkg.valid)
        assertEquals("PACKAGE_NAME_MISMATCH", wrongPkg.errorCode)

        val downgrade = AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = "com.remoteinside.app",
            installedVersionCode = 1802L,
            installedCertSha256s = setOf(certA),
            expectedVersionName = "0.18.2",
            archivePackageName = "com.remoteinside.app",
            archiveVersionCode = 1802L,
            archiveVersionName = "0.18.2",
            archiveCertSha256s = setOf(certA)
        )
        assertFalse(downgrade.valid)
        assertEquals("VERSION_CODE_NOT_NEWER", downgrade.errorCode)

        val mismatchedCode = AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = "com.remoteinside.app",
            installedVersionCode = 1801L,
            installedCertSha256s = setOf(certA),
            expectedVersionName = "0.18.2",
            archivePackageName = "com.remoteinside.app",
            archiveVersionCode = 1899L,
            archiveVersionName = "0.18.2",
            archiveCertSha256s = setOf(certA)
        )
        assertFalse(mismatchedCode.valid)
        assertEquals("ARCHIVE_VERSION_CODE_MISMATCH", mismatchedCode.errorCode)

        val wrongCert = AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = "com.remoteinside.app",
            installedVersionCode = 1801L,
            installedCertSha256s = setOf(certA),
            expectedVersionName = "0.18.2",
            archivePackageName = "com.remoteinside.app",
            archiveVersionCode = 1802L,
            archiveVersionName = "0.18.2",
            archiveCertSha256s = setOf(certB)
        )
        assertFalse(wrongCert.valid)
        assertEquals("SIGNING_CERT_MISMATCH", wrongCert.errorCode)

        val missingCert = AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = "com.remoteinside.app",
            installedVersionCode = 1801L,
            installedCertSha256s = setOf(certA),
            expectedVersionName = "0.18.2",
            archivePackageName = "com.remoteinside.app",
            archiveVersionCode = 1802L,
            archiveVersionName = "0.18.2",
            archiveCertSha256s = emptySet()
        )
        assertFalse(missingCert.valid)
        assertEquals("ARCHIVE_SIGNING_INFO_MISSING", missingCert.errorCode)
    }

    @Test
    fun cleanupPolicyDeletesOnlyAfterVerifiedNewVersionLaunchAndPreservesOnCancelOrDeleteFail() {
        assertEquals(
            PendingCleanupAction.NONE,
            AppUpdatePolicy.evaluatePendingCleanup(1801L, 0L, null)
        )
        assertEquals(
            PendingCleanupAction.KEEP_PENDING,
            AppUpdatePolicy.evaluatePendingCleanup(
                installedVersionCode = 1801L,
                pendingTargetVersionCode = 1802L,
                pendingFilePath = "/data/user/0/com.remoteinside.app/files/updates/remote-inside-v0.18.2.apk"
            )
        )
        assertEquals(
            PendingCleanupAction.DELETE_AND_CLEAR,
            AppUpdatePolicy.evaluatePendingCleanup(
                installedVersionCode = 1802L,
                pendingTargetVersionCode = 1802L,
                pendingFilePath = "/data/user/0/com.remoteinside.app/files/updates/remote-inside-v0.18.2.apk"
            )
        )
        assertEquals(
            PendingCleanupAction.CLEAR_RECORD_ONLY,
            AppUpdatePolicy.evaluatePendingCleanup(1802L, 1802L, "")
        )

        assertFalse(
            AppUpdatePolicy.evaluateCleanupPreferenceDisposition(
                fileExistedBeforeDelete = true,
                deleteSucceeded = false
            )
        )
        assertTrue(
            AppUpdatePolicy.evaluateCleanupPreferenceDisposition(
                fileExistedBeforeDelete = true,
                deleteSucceeded = true
            )
        )
        assertTrue(
            AppUpdatePolicy.evaluateCleanupPreferenceDisposition(
                fileExistedBeforeDelete = false,
                deleteSucceeded = false
            )
        )

        assertFalse(
            AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                fileName = "remote-inside-v0.18.2.apk",
                isStagingTemp = false,
                installedVersionCode = 1801L,
                activePendingFileName = "remote-inside-v0.18.2.apk"
            )
        )
        assertTrue(
            AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                fileName = "remote-inside-v0.18.1.apk",
                isStagingTemp = false,
                installedVersionCode = 1801L,
                activePendingFileName = "remote-inside-v0.18.2.apk"
            )
        )
        assertFalse(
            AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                fileName = "remote-inside-v0.18.2.apk",
                isStagingTemp = false,
                installedVersionCode = 1802L,
                activePendingFileName = "remote-inside-v0.18.2.apk"
            )
        )
        assertTrue(
            AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                fileName = "remote-inside-v0.18.2.apk",
                isStagingTemp = false,
                installedVersionCode = 1802L,
                activePendingFileName = null
            )
        )
        assertTrue(
            AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                fileName = "remote-inside-v0.18.2.apk.download",
                isStagingTemp = true,
                installedVersionCode = 1801L,
                activePendingFileName = null,
                hasActiveDownloadSession = false
            )
        )
        assertFalse(
            AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                fileName = "s-1",
                isStagingTemp = true,
                installedVersionCode = 1801L,
                activePendingFileName = null,
                hasActiveDownloadSession = true
            )
        )
    }
}
