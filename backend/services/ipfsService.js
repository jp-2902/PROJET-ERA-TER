const fs = require("fs");
const path = require("path");

// ============================================================
// PINATA CONFIGURATION
// ============================================================

function getPinataConfig() {
  const jwt =
    process.env.PINATA_JWT?.trim();

  if (!jwt) {
    throw new Error(
      "PINATA_JWT is missing."
    );
  }

  return {
    jwt,
  };
}

// ============================================================
// LOCAL ARTWORK IMAGE
// ============================================================

function getArtworkImagePath(
  artworkImage
) {
  if (!artworkImage) {
    throw new Error(
      "Artwork image is missing."
    );
  }

  const cleanPath =
    String(artworkImage)
      .replace(
        /^\/+/,
        ""
      );

  const fullPath =
    path.join(
      __dirname,
      "..",
      cleanPath
    );

  if (
    !fs.existsSync(
      fullPath
    )
  ) {
    throw new Error(
      `Artwork image file not found: ${fullPath}`
    );
  }

  return fullPath;
}

// ============================================================
// MIME TYPE
// ============================================================

function getMimeType(
  filePath
) {
  const extension =
    path
      .extname(filePath)
      .toLowerCase();

  if (
    extension === ".jpg" ||
    extension === ".jpeg"
  ) {
    return "image/jpeg";
  }

  if (
    extension === ".png"
  ) {
    return "image/png";
  }

  if (
    extension === ".webp"
  ) {
    return "image/webp";
  }

  return "application/octet-stream";
}

// ============================================================
// PINATA PUBLIC FILE UPLOAD
// ============================================================

async function uploadBufferToPinata({
  buffer,
  fileName,
  mimeType,
}) {
  const {
    jwt,
  } =
    getPinataConfig();

  const formData =
    new FormData();

  const blob =
    new Blob(
      [buffer],
      {
        type:
          mimeType ||
          "application/octet-stream",
      }
    );

  formData.append(
    "file",
    blob,
    fileName
  );

  formData.append(
    "network",
    "public"
  );

  const response =
    await fetch(
      "https://uploads.pinata.cloud/v3/files",
      {
        method:
          "POST",

        headers: {
          Authorization:
            `Bearer ${jwt}`,
        },

        body:
          formData,
      }
    );

  const raw =
    await response.text();

  let data = null;

  try {
    data =
      JSON.parse(raw);
  } catch {
    data = {
      raw,
    };
  }

  if (
    !response.ok
  ) {
    console.error(
      "PINATA ERROR STATUS:",
      response.status
    );

    console.error(
      "PINATA ERROR RESPONSE:",
      data
    );

    throw new Error(
      `Pinata upload failed with HTTP ${response.status}.`
    );
  }

  const cid =
    data?.data?.cid ||
    data?.cid ||
    data?.IpfsHash;

  if (!cid) {
    console.error(
      "PINATA RESPONSE:",
      data
    );

    throw new Error(
      "Pinata upload succeeded but no CID was returned."
    );
  }

  return {
    cid,

    ipfsURI:
      `ipfs://${cid}`,
  };
}

// ============================================================
// UPLOAD ARTWORK IMAGE
// ============================================================

async function uploadFileToIPFS(
  filePath
) {
  if (
    !filePath ||
    !fs.existsSync(
      filePath
    )
  ) {
    throw new Error(
      "File to upload does not exist."
    );
  }

  const buffer =
    fs.readFileSync(
      filePath
    );

  const fileName =
    path.basename(
      filePath
    );

  return uploadBufferToPinata({
    buffer,

    fileName,

    mimeType:
      getMimeType(
        filePath
      ),
  });
}

// ============================================================
// UPLOAD JSON METADATA
// ============================================================

async function uploadJSONToIPFS(
  metadata
) {
  if (
    !metadata ||
    typeof metadata !==
      "object"
  ) {
    throw new Error(
      "NFT metadata is required."
    );
  }

  const buffer =
    Buffer.from(
      JSON.stringify(
        metadata,
        null,
        2
      ),
      "utf8"
    );

  const result =
    await uploadBufferToPinata({
      buffer,

      fileName:
        "metadata.json",

      mimeType:
        "application/json",
    });

  return {
    cid:
      result.cid,

    metadataURI:
      result.ipfsURI,
  };
}

// ============================================================
// BUILD NFT METADATA
// ============================================================

function buildArtworkMetadata({
  artwork,
  artist,
  imageURI,
}) {
  return {
    name:
      artwork.title,

    description:
      artwork.description,

    image:
      imageURI,

    external_url:
      process.env.FRONTEND_URL
        ? `${process.env.FRONTEND_URL}/artworks/${artwork._id}`
        : undefined,

    attributes: [
      {
        trait_type:
          "Artist",

        value:
          artwork.artistName ||
          artist?.artistName ||
          `${artist?.firstName || ""} ${artist?.lastName || ""}`.trim(),
      },

      {
        trait_type:
          "Category",

        value:
          artwork.category ||
          "",
      },

      {
        trait_type:
          "Year",

        value:
          artwork.year ||
          "",
      },

      {
        trait_type:
          "Dimensions",

        value:
          artwork.dimensions ||
          "",
      },

      {
        trait_type:
          "Country",

        value:
          artwork.country ||
          "",
      },

      {
        trait_type:
          "Original",

        value:
          artwork.isOriginal
            ? "Yes"
            : "No",
      },

      {
        trait_type:
          "Messina Gallery Artwork ID",

        value:
          artwork._id.toString(),
      },

      {
        trait_type:
          "Artist Code",

        value:
          artwork.artistCode ||
          artist?.artistCode ||
          "",
      },
    ],

    properties: {
      platform:
        "MESSINA GALLERY",

      artworkId:
        artwork._id.toString(),

      artistId:
        artwork.artist?.toString?.() ||
        artist?._id?.toString?.() ||
        "",

      story:
        artwork.story ||
        "",

      inspiration:
        artwork.inspiration ||
        "",

      certificationNetwork:
        "Ethereum Sepolia",

      certificationType:
        "NFT originality certificate",
    },
  };
}

// ============================================================
// COMPLETE NFT METADATA UPLOAD
// ============================================================

async function createArtworkNFTMetadata({
  artwork,
  artist,
}) {
  if (!artwork) {
    throw new Error(
      "Artwork is required."
    );
  }

  const imagePath =
    getArtworkImagePath(
      artwork.image
    );

  const imageUpload =
    await uploadFileToIPFS(
      imagePath
    );

  const metadata =
    buildArtworkMetadata({
      artwork,
      artist,

      imageURI:
        imageUpload.ipfsURI,
    });

  const metadataUpload =
    await uploadJSONToIPFS(
      metadata
    );

  return {
    imageCID:
      imageUpload.cid,

    imageURI:
      imageUpload.ipfsURI,

    metadataCID:
      metadataUpload.cid,

    metadataURI:
      metadataUpload.metadataURI,

    metadata,
  };
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  createArtworkNFTMetadata,
  uploadFileToIPFS,
  uploadJSONToIPFS,
};
