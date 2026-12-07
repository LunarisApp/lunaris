export const macDesktopTargets = [
  "aarch64-apple-darwin",
  "x86_64-apple-darwin",
] as const;

type MacDesktopTarget = (typeof macDesktopTargets)[number];

export type DesktopGroup = "desktop" | "desktop-windows" | "desktop-linux";

export function desktopAssetNames(
  version: string,
  group: DesktopGroup,
  adhoc = false,
  macTarget?: MacDesktopTarget
) {
  const base = `Lunaris-desktop-${version}-`;
  const installer =
    group === "desktop"
      ? `${base}${macTarget ?? "universal"}${adhoc ? "-adhoc" : ""}.dmg`
      : group === "desktop-windows"
        ? `${base}x86_64-pc-windows-msvc.exe`
        : `${base}x86_64-unknown-linux-gnu.deb`;
  const update =
    group === "desktop"
      ? `${base}${macTarget ?? "universal"}${adhoc ? "-adhoc" : ""}.app.tar.gz`
      : group === "desktop-windows"
        ? installer
        : `${base}x86_64-unknown-linux-gnu.AppImage`;
  return { installer, update, signature: `${update}.sig` };
}

export function completeDesktopAssets(
  version: string,
  group: DesktopGroup,
  names: string[]
) {
  return [false, true].some((adhoc) => {
    const legacy = Object.values(desktopAssetNames(version, group, adhoc));
    const variants =
      group === "desktop"
        ? [
            legacy,
            macDesktopTargets.flatMap((target) =>
              Object.values(desktopAssetNames(version, group, adhoc, target))
            ),
          ]
        : [legacy];
    return variants.some((variant) => {
      const expected = new Set(variant);
      return (
        names.length === expected.size &&
        new Set(names).size === expected.size &&
        names.every((name) => expected.has(name))
      );
    });
  });
}

export function createDesktopUpdateManifest(
  version: string,
  repository: string,
  names: string[],
  readSignature: (name: string) => string
) {
  const platforms: Record<string, { url: string; signature: string }> = {};
  const splitMac = macDesktopTargets.some((target) =>
    [false, true].some((adhoc) =>
      Object.values(desktopAssetNames(version, "desktop", adhoc, target)).some(
        (name) => names.includes(name)
      )
    )
  );
  for (const [group, target, macTarget] of [
    ["desktop", "darwin-aarch64", splitMac ? macDesktopTargets[0] : undefined],
    ["desktop", "darwin-x86_64", splitMac ? macDesktopTargets[1] : undefined],
    ["desktop-windows", "windows-x86_64", undefined],
    ["desktop-linux", "linux-x86_64", undefined],
  ] as const) {
    const adhoc =
      group === "desktop" &&
      names.includes(
        desktopAssetNames(version, group, true, macTarget).installer
      );
    const assets = desktopAssetNames(version, group, adhoc, macTarget);
    if (!Object.values(assets).every((name) => names.includes(name))) {
      throw new Error(`Missing signed updater assets for ${group}`);
    }
    const signature = readSignature(assets.signature).trim();
    if (!signature) {
      throw new Error(`Empty updater signature: ${assets.signature}`);
    }
    platforms[target] = {
      url: `https://github.com/${repository}/releases/download/v${version}/${assets.update}`,
      signature,
    };
  }
  return { version, platforms };
}
