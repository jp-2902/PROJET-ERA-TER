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

// ------------------------------------------------------------
// Generic security test identities
//
// No account is hard-coded.
//
// TEST_OWNER_ARTIST_TOKEN
//   Token of an artist who owns TEST_OWNER_ARTWORK_ID.
//
// TEST_OTHER_ARTIST_TOKEN
//   Token of another authenticated artist.
//
// TEST_REGULAR_USER_TOKEN
//   Token of an authenticated user whose role is "user".
//
// TEST_OWNER_ARTWORK_ID
//   ID of an artwork belonging to the owner artist.
// ------------------------------------------------------------

const ownerArtistToken =
  process.env
    .TEST_OWNER_ARTIST_TOKEN ||
  "";

const otherArtistToken =
  process.env
    .TEST_OTHER_ARTIST_TOKEN ||
  "";

const regularUserToken =
  process.env
    .TEST_REGULAR_USER_TOKEN ||
  "";

const ownerArtworkId =
  process.env
    .TEST_OWNER_ARTWORK_ID ||
  "";

const SECURITY_TEST_READY =
  Boolean(
    ownerArtistToken &&
      otherArtistToken &&
      regularUserToken &&
      ownerArtworkId
  );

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

function securityTest(
  name,
  fn
) {
  test(
    name,
    {
      skip:
        !SECURITY_TEST_READY,
    },
    fn
  );
}

// ============================================================
// CONFIGURATION CHECK
// ============================================================

test(
  "Artwork security: configuration information",
  () => {
    if (
      SECURITY_TEST_READY
    ) {
      console.log(
        "✅ Artwork access security tests are configured."
      );

      return;
    }

    console.log(
      [
        "",
        "ℹ️ Artwork access security tests skipped.",
        "",
        "Define these environment variables to run them:",
        "",
        "TEST_OWNER_ARTIST_TOKEN",
        "TEST_OTHER_ARTIST_TOKEN",
        "TEST_REGULAR_USER_TOKEN",
        "TEST_OWNER_ARTWORK_ID",
        "",
      ].join("\n")
    );
  }
);

// ============================================================
// TEST 1
// OWNER ARTIST CAN ACCESS OWN ARTWORK
// ============================================================

securityTest(
  "Artwork security: owner artist can update own artwork",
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

          body: {},
        }
      );

    assert.equal(
      response.status,
      200,
      `Expected 200 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      true
    );
  }
);

// ============================================================
// TEST 2
// ANOTHER ARTIST CANNOT UPDATE THE ARTWORK
// ============================================================

securityTest(
  "Artwork security: another artist cannot update an artwork they do not own",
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
            otherArtistToken,

          body: {
            price:
              999999,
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

    assert.match(
      String(
        body?.message ||
          ""
      ),
      /not found|not its owner/i
    );
  }
);

// ============================================================
// TEST 3
// ANOTHER ARTIST CANNOT DELETE THE ARTWORK
// ============================================================

securityTest(
  "Artwork security: another artist cannot delete an artwork they do not own",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${ownerArtworkId}`,
        {
          method:
            "DELETE",

          token:
            otherArtistToken,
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

    assert.match(
      String(
        body?.message ||
          ""
      ),
      /not found|not its owner/i
    );
  }
);

// ============================================================
// TEST 4
// ANOTHER ARTIST CANNOT CREATE INTERNAL CERTIFICATE
// ============================================================

securityTest(
  "Artwork security: another artist cannot certify an artwork they do not own",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${ownerArtworkId}/certificate`,
        {
          method:
            "POST",

          token:
            otherArtistToken,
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

    assert.match(
      String(
        body?.message ||
          ""
      ),
      /not found|not its owner/i
    );
  }
);

// ============================================================
// TEST 5
// ANOTHER ARTIST CANNOT START NFT CERTIFICATION
// ============================================================

securityTest(
  "Artwork security: another artist cannot NFT-certify an artwork they do not own",
  async () => {
    const {
      response,
      body,
    } =
      await request(
        `/api/artworks/${ownerArtworkId}/nft-certification`,
        {
          method:
            "POST",

          token:
            otherArtistToken,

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

    assert.match(
      String(
        body?.message ||
          ""
      ),
      /not found|not its owner/i
    );
  }
);

// ============================================================
// TEST 6
// UNAUTHENTICATED USER
// ============================================================

securityTest(
  "Artwork security: unauthenticated request cannot update an artwork",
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

          body: {},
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

// ============================================================
// TEST 7
// AUTHENTICATED NON-ARTIST
// ============================================================

securityTest(
  "Artwork security: regular user cannot update an artist artwork",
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
            regularUserToken,

          body: {},
        }
      );

    assert.equal(
      response.status,
      403,
      `Expected 403 but received ${response.status}: ${JSON.stringify(body)}`
    );

    assert.equal(
      body?.success,
      false
    );
  }
);
