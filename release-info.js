(() => {
  'use strict';

  const repository = 'xelawave/funpay-advanced';
  const releasesUrl = `https://github.com/${repository}/releases`;
  const versionPattern = /^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2,3}$/;
  const isVersion = value => typeof value === 'string' && versionPattern.test(value)
    && value.split('.').every(part => Number(part) <= 65535);

  function compareVersions(first, second) {
    const a = first.split('.').map(Number);
    const b = second.split('.').map(Number);
    for (let index = 0; index < 4; index += 1) {
      const difference = (a[index] ?? 0) - (b[index] ?? 0);
      if (difference) return difference;
    }
    return 0;
  }

  const archiveName = version => `funpay-advanced-${version}.zip`;
  const downloadUrl = version => `${releasesUrl}/download/v${version}/${archiveName(version)}`;

  globalThis.fpaReleaseInfo = {
    repository, releasesUrl, isVersion, compareVersions, archiveName, downloadUrl,
    autoKey: 'fpaAutomaticUpdateCheck', catalogKey: 'fpaReleaseCatalog'
  };
})();
