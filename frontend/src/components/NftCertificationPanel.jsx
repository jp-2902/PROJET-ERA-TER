import {
  useState,
} from "react";

import { Icon } from "@iconify/react";

import api from "../api";

function NftCertificationPanel({
  artwork,
  onUpdated,
}) {
  const [
    wallet,
    setWallet,
  ] = useState("");

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  if (!artwork) {
    return null;
  }

  // ============================================================
  // INTERNAL CERTIFICATE
  // ============================================================

  const hasValidCertificate =
    artwork.certificate?.authenticated ===
      true ||
    artwork.certificate?.status ===
      "Authenticated";

  // ============================================================
  // NFT STATUS
  // ============================================================

  const nftStatus =
    artwork.nftCertification?.status ||
    "Not requested";

  const isPending =
    nftStatus === "Pending";

  const isCertified =
    nftStatus === "Certified";

  const isFailed =
    nftStatus === "Failed";

  // ============================================================
  // ELIGIBILITY
  // ============================================================

  const isEligible =
    artwork.isOriginal &&
    hasValidCertificate;

  // ============================================================
  // CERTIFY NFT
  // ============================================================

  const certifyAsNFT =
    async () => {
      setError("");
      setSuccess("");

      const normalizedWallet =
        wallet.trim();

      if (!normalizedWallet) {
        setError(
          "Ethereum wallet address is required."
        );

        return;
      }

      if (
        !/^0x[a-fA-F0-9]{40}$/.test(
          normalizedWallet
        )
      ) {
        setError(
          "Please enter a valid Ethereum wallet address."
        );

        return;
      }

      try {
        setSubmitting(true);

        const response =
          await api.post(
            `/api/artworks/${artwork._id}/nft-certification`,
            {
              artistWallet:
                normalizedWallet,
            }
          );

        const updatedArtwork =
          response.data?.artwork;

        if (
          updatedArtwork &&
          typeof onUpdated ===
            "function"
        ) {
          onUpdated(
            updatedArtwork
          );
        }

        setSuccess(
          "NFT certification completed successfully on Ethereum Sepolia."
        );

        setWallet("");
      } catch (
        requestError
      ) {
        console.error(
          "NFT certification error:",
          requestError
        );

        setError(
          requestError.response?.data
            ?.message ||
            requestError.response?.data
              ?.error ||
            "Unable to complete NFT certification."
        );

        const returnedNFT =
          requestError.response?.data
            ?.nftCertification;

        if (
          returnedNFT &&
          typeof onUpdated ===
            "function"
        ) {
          onUpdated({
            ...artwork,

            nftCertification:
              returnedNFT,
          });
        }
      } finally {
        setSubmitting(false);
      }
    };

  // ============================================================
  // NOT ELIGIBLE
  // ============================================================

  if (!isEligible) {
    return null;
  }

  // ============================================================
  // DISPLAY
  // ============================================================

  return (
    <div
      className="
        mt-5
        p-4
        bg-[#F3FAFF]
        dark:bg-[#102A43]
        border
        border-[#D6EAF8]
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
          width="20"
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
            font-semibold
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
            text-sm
            font-semibold
          "
        >
          NFT Certification
        </p>

        <span
          className={`
            px-2.5
            py-1
            text-[9px]
            uppercase
            tracking-[0.12em]
            font-semibold

            ${
              isCertified
                ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-300"
                : isPending
                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                : isFailed
                ? "bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-300"
                : "bg-white text-[#718296] dark:bg-white/10 dark:text-white/70"
            }
          `}
        >
          {nftStatus}
        </span>
      </div>

      {/* ======================================================
          CERTIFIED
      ====================================================== */}

      {isCertified && (
        <div
          className="
            mt-4
            space-y-3
          "
        >
          {artwork.nftCertification
            ?.tokenId && (
            <div>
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
                {
                  artwork
                    .nftCertification
                    .tokenId
                }
              </p>
            </div>
          )}

          {artwork.nftCertification
            ?.transactionHash && (
            <div>
              <p
                className="
                  text-[9px]
                  uppercase
                  tracking-[0.14em]
                  text-[#718296]
                "
              >
                Transaction
              </p>

              <p
                className="
                  mt-1
                  text-xs
                  break-all
                  text-[#718296]
                "
              >
                {
                  artwork
                    .nftCertification
                    .transactionHash
                }
              </p>
            </div>
          )}

          {artwork.nftCertification
            ?.explorerUrl && (
            <a
              href={
                artwork
                  .nftCertification
                  .explorerUrl
              }
              target="_blank"
              rel="noreferrer"
              className="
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
                width="16"
              />

              View on Etherscan
            </a>
          )}
        </div>
      )}

      {/* ======================================================
          PENDING
      ====================================================== */}

      {isPending && (
        <div
          className="
            mt-4
            flex
            items-center
            gap-3
            text-sm
            text-amber-700
            dark:text-amber-300
          "
        >
          <Icon
            icon="mdi:loading"
            width="18"
            className="
              animate-spin
            "
          />

          NFT certification is being
          processed.
        </div>
      )}

      {/* ======================================================
          REQUEST
      ====================================================== */}

      {!isCertified &&
        !isPending && (
          <div
            className="
              mt-4
            "
          >
            <p
              className="
                text-xs
                leading-5
                text-[#718296]
                dark:text-white/60
              "
            >
              Enter the Ethereum
              Sepolia wallet that will
              receive the NFT
              certificate.
            </p>

            <input
              type="text"
              value={wallet}
              onChange={(event) =>
                setWallet(
                  event.target.value
                )
              }
              placeholder="0x..."
              autoComplete="off"
              className="
                mt-3
                w-full
                px-3
                py-3
                bg-white
                dark:bg-[#071A2B]
                border
                border-[#CAD8E5]
                dark:border-white/10
                outline-none
                text-xs
                focus:border-[#168BE8]
              "
            />

            <button
              type="button"
              disabled={submitting}
              onClick={
                certifyAsNFT
              }
              className="
                mt-3
                w-full
                h-11
                inline-flex
                items-center
                justify-center
                gap-2
                bg-[#168BE8]
                text-white
                text-xs
                font-semibold
                disabled:opacity-50
              "
            >
              {submitting ? (
                <>
                  <Icon
                    icon="mdi:loading"
                    width="18"
                    className="
                      animate-spin
                    "
                  />

                  Certifying...
                </>
              ) : (
                <>
                  <Icon
                    icon="mdi:ethereum"
                    width="18"
                  />

                  Certify as NFT
                </>
              )}
            </button>
          </div>
        )}

      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <p
          className="
            mt-3
            text-xs
            leading-5
            text-red-500
          "
        >
          {error}
        </p>
      )}

      {/* ======================================================
          SUCCESS
      ====================================================== */}

      {success && (
        <p
          className="
            mt-3
            text-xs
            leading-5
            text-green-600
            dark:text-green-300
          "
        >
          {success}
        </p>
      )}
    </div>
  );
}

export default NftCertificationPanel;
