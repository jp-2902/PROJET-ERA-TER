const test =
  require("node:test");

const assert =
  require("node:assert/strict");

// ============================================================
// CONFIGURATION
// ============================================================

const BASE_URL =
  process.env.TEST_API_URL ||
  "http://localhost:5001";

const ownerArtistToken =
  process.env
    .TEST_VALIDATION_OWNER_TOKEN ||
  "";

const ownerArtworkId =
  process.env
    .TEST_VALIDATION_ARTWORK_ID ||
  "";

const VALIDATION_READY =
  Boolean(
    ownerArtistToken &&
      ownerArtworkId
  );

// Valid MongoDB ObjectId that should not exist.
const UNKNOWN_ARTWORK_ID =
  "000000000000000000000001";

// ============================================================
// HELPERS
// ============================================================

async function request(
  path,
  {
    method = "GET",
    token = "",
    body,
  } = {}
) {
  const headers = {};

  if (token) {
    headers.Authorization =
      `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] =
      "application/json";
  }

  const response =
    await fetch(
      `${BASE_URL}${path}`,
      {
        method,
        headers,

        body:
          body !== undefined
            ? JSON.stringify(
                body
              )
            : undefined,
      }
    );

  let responseBody =
    null;

  try {
    responseBody =
      await response.json();
  } catch {
    responseBody =
      null;
  }

  return {
    response,
    body:
      responseBody,
  };
}

function validationTest(
  name,
  fn
) {
  test(
    name,
    {
      skip:
        !VALIDATION_READY,
    },
    fn
  );
}

// ============================================================
// CONFIGURATION INFORMATION
// ============================================================

test(
  "Artwork validation: configuration information",
  () => {
    if (
      VALIDATION_READY
    ) {
      console.log(
        "✅ Artwork validation tests are configured."
      );

      return;
    }

    console.log(
      [
        "",
        "ℹ️ Artwork validation tests skipped.",
        "",
        "Use the validation runner to configure them automatically:",
        "",
        "node scripts/runArtworkValidationTests.js",
        "",
      ].join("\n")
    );
  }
);

// ============================================================
// TEST 1
// NEGATIVE PRICE
// ============================================================

validationTest(
  "Artwork validation: negative price must be rejected",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${ownerArtworkId}`,
        {
          method:
            "PUT",

          token:
            ownerArtistToken,

          body: {
            price:
              -1,
          },
        }
      );

    assert.equal(
      response.status,
      400,
      `Expected 400 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 2
// NON NUMERIC PRICE
// ============================================================

validationTest(
  "Artwork validation: non numeric price must be rejected",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${ownerArtworkId}`,
        {
          method:
            "PUT",

          token:
            ownerArtistToken,

          body: {
            price:
              "invalid-price",
          },
        }
      );

    assert.equal(
      response.status,
      400,
      `Expected 400 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 3
// UNKNOWN ARTWORK UPDATE
// ============================================================

validationTest(
  "Artwork validation: unknown artwork cannot be updated",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${UNKNOWN_ARTWORK_ID}`,
        {
          method:
            "PUT",

          token:
            ownerArtistToken,

          body: {
            price:
              100,
          },
        }
      );

    assert.equal(
      response.status,
      404,
      `Expected 404 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 4
// UNKNOWN ARTWORK CERTIFICATE
// ============================================================

validationTest(
  "Artwork validation: unknown artwork cannot receive an internal certificate",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${UNKNOWN_ARTWORK_ID}/certificate`,
        {
          method:
            "POST",

          token:
            ownerArtistToken,
        }
      );

    assert.equal(
      response.status,
      404,
      `Expected 404 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 5
// UNKNOWN ARTWORK NFT
// ============================================================

validationTest(
  "Artwork validation: unknown artwork cannot receive NFT certification",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${UNKNOWN_ARTWORK_ID}/nft-certification`,
        {
          method:
            "POST",

          token:
            ownerArtistToken,

          body: {
            artistWallet:
              "0x0000000000000000000000000000000000000001",
          },
        }
      );

    assert.equal(
      response.status,
      404,
      `Expected 404 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);

// ============================================================
// TEST 6
// CREATE ARTWORK WITHOUT AUTHENTICATION
// ============================================================

test(
  "Artwork validation: unauthenticated artwork creation must be rejected",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        "/api/artworks",
        {
          method:
            "POST",

          body: {
            title:
              "Validation test",

            description:
              "Validation test",

            category:
              "Painting",

            price:
              -10,
          },
        }
      );

    assert.equal(
      response.status,
      401,
      `Expected 401 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);
