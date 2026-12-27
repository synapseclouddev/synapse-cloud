import Link from "next/link";

import { Email, Issues, LegalPage } from "@/features/legal/page";
import { REPO } from "@/lib/docs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Terms of Use · Synapse",
  "The rules for using the public Synapse server, web app and website.",
  "/terms",
);

export default function Terms() {
  return (
    <LegalPage title="Terms of Use">
      <p>
        These terms apply to the public server at <code>server.synapsecloud.dev</code>, and to this website and the web app at <code>app.synapsecloud.dev</code>, run
        by the maintainers of Synapse. By using them you accept these terms. If you do not accept them, do not use the services.
      </p>

      <h2 id="software">The software and the services</h2>
      <p>
        Synapse is free, open-source software under the{" "}
        <a href={`${REPO}/blob/master/LICENSE`} target="_blank" rel="noopener noreferrer">
          Apache License 2.0
        </a>
        
        . The web app is under the{" "}
        <a href="https://github.com/synapseclouddev/synapse-cloud/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">
          GNU AGPL 3.0
        </a>
        . The licences govern the code. These terms govern the services run by the maintainers and do not limit your rights under the licence. A server you run yourself is
        your responsibility.
      </p>

      <h2 id="tokens">Your cluster, account and tokens</h2>
      <ul>
        <li>The admin token and the owner&apos;s email and password are the keys to your cluster. Whoever has either can run any command, outside any sandbox and with the permissions of the agent&apos;s user, on every machine connected with the command line agent or the desktop app. The Linux version of the Android app also runs commands, with the permissions of that app, and a command there can read the key of the phone. Browsers and the standard Android app run only sandboxed WebAssembly.</li>
        <li>The join token adds machines to your cluster.</li>
        <li>Keep both tokens secret. A lost admin token cannot be recovered. A revoked machine that still has the join token can join again.</li>
        <li>You are responsible for which machines join, who holds your tokens or password and everything sent through your cluster.</li>
        <li>Give a true email address that you control for your account, and keep your password secret. Whoever can read that mailbox can reset the password. You are responsible for what is done with your account.</li>
      </ul>

      <h2 id="use">Acceptable use</h2>
      <p>You must not:</p>
      <ul>
        <li>install an agent or run work on a machine without the permission of its owner;</li>
        <li>mine cryptocurrency on machines that belong to others;</li>
        <li>attack, scan, flood or try to break into any system, including the services themselves;</li>
        <li>distribute malware or build a botnet;</li>
        <li>process or store unlawful content, or personal data without a legal basis;</li>
        <li>get around request, storage or node limits, or harm the service for others;</li>
        <li>break any law that applies to you.</li>
      </ul>

      <h2 id="availability">Availability and removal</h2>
      <p>
        The public services are free and come with no guarantee of availability. They are early-stage software with limits on use, and data on them is temporary. The
        maintainers may change, suspend or end them, and may refuse, suspend or remove a cluster or machine, at any time and without notice, especially after a breach of these
        terms.
      </p>

      <h2 id="warranty">No warranty and liability</h2>
      <p>
        The software and the services are provided as is, without warranties of any kind. Keep your own copies of your data and check results before you rely on them. To the
        extent the law permits, the maintainers are not liable for loss of data, lost profit, interruption or damage to machines resulting from their use. Nothing here removes
        rights that Brazilian law does not allow to be waived, including consumer rights.
      </p>

      <h2 id="privacy">Privacy</h2>
      <p>
        The <Link href="/privacy">Privacy Policy</Link> explains what data is handled.
      </p>

      <h2 id="law">Law and changes</h2>
      <p>
        These terms are governed by the laws of Brazil. They may be updated, and the date at the top shows the latest version. Using the services after a change means you
        accept it.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Write to <Email /> or use the project&apos;s <Issues>GitHub issues</Issues>. Issues are public: do not put personal data or tokens in them. Report vulnerabilities as
        described in the{" "}
        <a href={`${REPO}/blob/master/SECURITY.md`} target="_blank" rel="noopener noreferrer">
          security policy
        </a>
        .
      </p>
    </LegalPage>
  );
}
