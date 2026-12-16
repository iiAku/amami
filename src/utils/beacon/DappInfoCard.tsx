import { AspectRatio, Image } from "@amami/components";

import { memo, useState } from "react";

import { WindowLinkIcon } from "../../assets/icons/WindowLink";

export const DappInfoCard = memo(function DappInfoCard({
  icon,
  name,
}: {
  icon?: string;
  name: string;
}) {
  const [isIconBroken, setIsIconBroken] = useState(false);
  const showFallback = !icon || isIconBroken;

  return (
    <div className="flex items-center gap-3 rounded-lg bg-gray-800 p-3.75">
      <AspectRatio className="shrink-0 rounded-lg inline-15" ratio={1}>
        {showFallback ? (
          <div className="
            flex items-center justify-center bg-gray-700 block-full inline-full
          ">
            <WindowLinkIcon className="block-6 inline-6" />
          </div>
        ) : (
          <Image
            className="rounded-lg object-cover block-full inline-full"
            onError={() => setIsIconBroken(true)}
            src={icon}
          />
        )}
      </AspectRatio>
      <div className="flex flex-1 items-center min-inline-0">
        <h2 className="truncate text-base font-semibold" title={name}>
          {name}
        </h2>
      </div>
    </div>
  );
});
