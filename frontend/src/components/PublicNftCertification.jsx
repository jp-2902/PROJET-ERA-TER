import { Icon } from "@iconify/react";

function PublicNftCertification({
  artwork,
}) {
  const nft =
    artwork?.nftCertification;

  if (
    !nft ||
    nft.status !== "Certified"
  ) {
    return null;
  }

  return (
    <div
      className="
        mt-5
        pt-5
        border-t
        border-[#E5EEF5]
        dark:border-white/10
      "
    >
      <div
        className="
          flex
          items-center
          gap-2
        "
      >
        <Icon
          icon="mdi:ethereum"
          width="18"
          className="
            text-[#168BE8]
          "
        />

        <p
          className="
            text-[9px]
            uppercase
            tracking-[0.18em]
            text-[#168BE8]
          "
        >
          Ethereum Sepolia
        </p>
      </div>

      <div
        className="
          mt-3
          flex
          items-center
          justify-between
          gap-3
        "
      >
        <p
          className="
            text-xs
            font-semibold
            uppercase
            tracking-[0.12em]
          "
        >
          NFT Certification
        </p>

        <span
          className="
            px-2.5
            py-1
            bg-green-100
            dark:bg-green-950/30
            text-green-700
            dark:text-green-300
            text-[9px]
            font-semibold
            uppercase
            tracking-[0.12em]
          "
        >
          Certified
        </span>
      </div>

      {nft.tokenId && (
        <div
          className="
            mt-4
          "
        >
          <p
            className="
              text-[9px]
              uppercase
              tracking-[0.14em]
              text-[#718296]
            "
          >
            Token ID
          </p>

          <p
            className="
              mt-1
              text-sm
              font-semibold
            "
          >
            {nft.tokenId}
          </p>
        </div>
      )}

      {nft.explorerUrl && (
        <a
          href={
            nft.explorerUrl
          }
          target="_blank"
          rel="noreferrer"
          className="
            mt-4
            inline-flex
            items-center
            gap-2
            text-xs
            font-semibold
            text-[#168BE8]
          "
        >
          <Icon
            icon="mdi:open-in-new"
            width="15"
          />

          View on Etherscan
        </a>
      )}
    </div>
  );
}

export default PublicNftCertification;
