"use client";

import Image from "next/image";
import { useState } from "react";
import { UserRound } from "lucide-react";
import { profilePhotoVersion } from "@/lib/profile-photo";
import { useI18n } from "@/components/i18n/language-provider";

export function UserAvatar({ name, image, className = "size-11" }: { name: string; image: string | null; className?: string }) {
  const { t } = useI18n();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const source = image && (profilePhotoVersion(image) || image.startsWith("blob:")) ? image : null;

  return (
    <span role="img" aria-label={t("Profile photo of {name}", { name })} className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-muted text-foreground [scrollbar-gutter:auto] ${className}`}>
      {source && source !== failedImage ? <Image src={source} alt="" fill sizes="96px" unoptimized className="object-cover [scrollbar-gutter:auto]" onError={() => setFailedImage(source)} /> : <UserRound className="size-1/2 shrink-0 [scrollbar-gutter:auto]" aria-hidden />}
    </span>
  );
}
