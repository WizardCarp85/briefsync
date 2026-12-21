import Image from "next/image";

export function BriefSyncLogo({ size = 28 }: { size?: number }) {
  return (
    <Image
      src="/logonew.png"
      alt="BriefSync"
      width={size}
      height={size}
      className="shrink-0 rounded-md object-contain"
      priority
    />
  );
}
