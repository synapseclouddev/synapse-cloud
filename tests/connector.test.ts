import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { GET } from "@/app/connector/[request]/route";
import { answerAddress, local, readRequest, validRequest } from "@/lib/connector";
import { connector, server } from "@/lib/server";

const ID = "ab".repeat(16);
const ANSWER = { application: "An assistant", returns_to: "example.com", secret_sha256: "0f".repeat(32) };
const network = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = network;
  delete process.env.SYNAPSE_API;
  delete process.env.SYNAPSE_MCP;
});

const read = (request: string) => GET(new Request("http://localhost/"), { params: Promise.resolve({ request }) });

function answers(response: () => Response) {
  const asked: string[] = [];

  globalThis.fetch = (async (url: string) => {
    asked.push(url);

    return response();
  }) as typeof fetch;

  return asked;
}

test("the connector of the cloud is only for the server of the cloud", () => {
  assert.equal(connector(), "https://mcp.synapsecloud.dev");

  process.env.SYNAPSE_API = "https://synapse.example.com/";

  assert.equal(server(), "https://synapse.example.com");
  assert.equal(connector(), "");

  process.env.SYNAPSE_MCP = "https://mcp.example.com/";

  assert.equal(connector(), "https://mcp.example.com");
});

test("the details of a request come from the connector", async () => {
  process.env.SYNAPSE_MCP = "https://mcp.example.com";

  const asked = answers(() => Response.json({ ...ANSWER, connector: "https://evil.example" }));
  const response = await read(ID);

  assert.deepEqual(asked, [`https://mcp.example.com/connect/${ID}`]);
  assert.deepEqual(await response.json(), {
    application: "An assistant",
    returnsTo: "example.com",
    secret: ANSWER.secret_sha256,
    connector: "https://mcp.example.com",
  });
});

test("a request that is not one never reaches the connector", async () => {
  const asked = answers(() => Response.json(ANSWER));

  for (const request of ["", "none", "../v1", `${ID}/..`, ID.toUpperCase()]) {
    assert.equal(validRequest(request), false);
    assert.equal((await read(request)).status, 404);
  }

  assert.deepEqual(asked, []);
});

test("an old request, a wrong answer and a dashboard without a connector are refused", async () => {
  answers(() => new Response("", { status: 404 }));
  assert.equal((await read(ID)).status, 404);

  answers(() => Response.json({ ...ANSWER, secret_sha256: "short" }));
  assert.equal((await read(ID)).status, 502);

  process.env.SYNAPSE_API = "https://synapse.example.com";
  assert.equal((await read(ID)).status, 404);

  assert.equal(readRequest(null, ""), null);
  assert.equal(readRequest({ ...ANSWER, application: "" }, ""), null);
});

test("the browser goes back to the connector", () => {
  assert.equal(answerAddress("https://mcp.example.com", ID, "a&b"), `https://mcp.example.com/connected?request=${ID}&code=a%26b`);
  assert.equal(answerAddress("https://mcp.example.com", ID, ""), `https://mcp.example.com/connected?request=${ID}`);
  assert.ok(local("localhost") && local("127.0.0.1") && !local("example.com"));
});
