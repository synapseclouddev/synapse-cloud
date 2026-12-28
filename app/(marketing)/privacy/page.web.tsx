import Link from "next/link";

import { Email, Issues, LegalPage } from "@/features/legal/page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Privacy Policy · Synapse",
  "What the public Synapse server, web app and website collect, why, and for how long.",
  "/privacy",
);

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains how personal data is handled by the services run by the maintainers of Synapse, under Brazil&apos;s General Data Protection Law (LGPD, Law
        13.709/2018).
      </p>

      <h2 id="scope">What this covers</h2>
      <ul>
        <li>The public server at <code>server.synapsecloud.dev</code>.</li>
        <li>This website and the web app, both at <code>app.synapsecloud.dev</code>.</li>
        <li>The connector for AI assistants (MCP server) at <code>mcp.synapsecloud.dev</code>.</li>
      </ul>
      <p>
        Synapse is also software you can run yourself. Data on a server run by you or by someone else never reaches the maintainers through that server, and whoever runs it
        is responsible for it.
      </p>
      <p>The maintainers of Synapse are the controller of the data described here. Contact: <Email />.</p>

      <h2 id="data">What the server receives</h2>
      <div className="doc-table">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Account email</td>
              <td>Given by the cluster owner, unique on the server and not verified. Used to identify the cluster owner, to sign in and to send password recovery links.</td>
            </tr>
            <tr>
              <td>Account password</td>
              <td>Stored only as a salted hash. The password itself is not kept.</td>
            </tr>
            <tr>
              <td>Sessions and recovery links</td>
              <td>A hash of the token of each open session and of each password recovery link, with the time it expires.</td>
            </tr>
            <tr>
              <td>Cluster identifier and tokens</td>
              <td>
                An identifier derived from your tokens. The join token of a cluster that has an owner is stored as it is, because the owner sees it after signing in. The admin
                token is received in requests and is not stored.
              </td>
            </tr>
            <tr>
              <td>Machine details</td>
              <td>
                Node name (the computer&apos;s host name or the phone model, unless you choose another), operating system, processor architecture, number of CPUs, memory,
                labels, taints, whether shell commands are accepted, whether the machine runs on battery and whether it is paused.
              </td>
            </tr>
            <tr>
              <td>Machine usage</td>
              <td>Recent CPU and memory use, free and total disk space and number of task slots.</td>
            </tr>
            <tr>
              <td>Node keys</td>
              <td>The public key of each machine, when it was last seen and whether it was revoked or drained. The private key stays on the machine.</td>
            </tr>
            <tr>
              <td>Work you send</td>
              <td>
                Commands, arguments, environment variables, workflows, container image names, WebAssembly modules and input files. In the Workflows page, the pipeline text you are
                editing, its repository, reference and inputs are sent to the server to be translated.
              </td>
            </tr>
            <tr>
              <td>Results</td>
              <td>Output files, logs, outcome and history of each task, and a record of how often each machine&apos;s results matched.</td>
            </tr>
            <tr>
              <td>IP address</td>
              <td>
                Used to limit requests, attempts to sign in, password recoveries, new clusters and other abuse. The web app passes your address on to the server. The Synapse software keeps it in memory only, for up to about a day, and
                does not write it to its database. The network and hosting equipment in front of the server may keep its own technical records.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Commands, variables, files and logs may contain personal data or secrets, depending on what you put in them. Do not send sensitive personal data or secrets to the
        public server. The operator of a server can read what it holds, and commands, variables, modules, inputs, results and join tokens are not encrypted by Synapse while stored.
      </p>

      <h2 id="errors">Error and performance reports</h2>
      <p>
        When this website, the web app or the server that serves them fails, a report is sent to Sentry. About one in ten page loads, navigations and requests also sends its
        timing. A report has:
      </p>
      <ul>
        <li>the type and first line of the error message, from which e-mail addresses, IP addresses, tokens and quoted text are removed;</li>
        <li>the position in the code where it happened;</li>
        <li>the path of the page or request without its query, fragment or identifiers, with its method, status and duration;</li>
        <li>the time, random identifiers of the report, and the versions of the system that runs the web app and of the reporting library.</li>
      </ul>
      <p>
        It does not have tokens, commands, task logs, request or response bodies, headers, cookies, e-mail addresses, your IP address or a recording of the screen. Sentry
        receives the report from your browser, so it sees the address and browser name of that connection, and the reports ask it not to record the address. A web app that you
        run yourself sends nothing.
      </p>

      <h2 id="purposes">Why it is used and on what legal basis</h2>
      <ul>
        <li>To run your cluster: register machines, schedule work and return results. Basis: performance of a contract at your request (art. 7, V).</li>
        <li>To identify the cluster owner, sign you in and recover your password. Basis: performance of a contract (art. 7, V).</li>
        <li>To protect the service from abuse and to fix failures. Basis: legitimate interest (art. 7, IX).</li>
        <li>To comply with the law or a valid order from an authority. Basis: legal obligation (art. 7, II) or the regular exercise of rights (art. 7, VI).</li>
      </ul>
      <p>The data is not sold, not used for advertising and not used to build profiles.</p>

      <h2 id="browser">Cookies and browser storage</h2>
      <p>The website and the web app set no cookies and use no analytics or advertising trackers. They use your browser&apos;s storage, which stays on your device:</p>
      <ul>
        <li><strong>Web app:</strong> the token of your session, or your admin token when you sign in with it, the state of the side menu, the workflow text you are editing, its repository and reference and the last run you opened.</li>
        <li><strong>Browser node page of a server (<code>/join</code>):</strong> the node key and your settings, and the join token until the browser session ends.</li>
        <li><strong>Website:</strong> a copy of the latest release information, to show the downloads.</li>
      </ul>
      <p>Clear the site data in your browser to remove all of it. Signing out of the web app removes its token. If you lose the admin token, it cannot be recovered.</p>

      <h2 id="devices">What the apps keep on your machines</h2>
      <p>
        The agent keeps its private node key in a file and deletes the working folder of each task after it ends. The desktop app keeps its mode, server address, the owner&apos;s
        email, tokens and open session in a settings file, never the password, and the state of a server it runs in a database file. The Android app keeps the server address, join token, node name and your rules in its private storage, excluded from backups. This data stays on the
        device.
      </p>

      <h2 id="retention">How long it is kept</h2>
      <ul>
        <li>Finished jobs, with their commands, files and logs, and finished workflows: 24 hours. A full cluster may delete its oldest finished jobs after 10 minutes.</li>
        <li>Unused modules: 24 hours. A task that no machine took ends as failed after 24 hours, and is then kept like any finished job.</li>
        <li>Machine details and usage: in memory only, removed about 10 minutes after the machine goes silent and has no running task, or about an hour if it was paused.</li>
        <li>Node keys: at least 30 days after the machine was last seen, then removed when another machine next joins a cluster of the server.</li>
        <li>Request counters by IP address: in memory, up to about a day.</li>
        <li>Attempts to sign in or recover a password, by email and by IP address: in memory, about 15 minutes.</li>
        <li>
          Sessions: until you sign out or the password changes, and for 7 days at most. The record of an expired session is removed when someone next signs in to the server.
        </li>
        <li>Password recovery links: in memory. Each works once and for 30 minutes.</li>
        <li>Account email, password hash, cluster identifier and join token: until you ask for their removal.</li>
      </ul>
      <p>
        These are the software&apos;s default limits. The server is not an archive: keep your own copy of anything you need. A server restart may discard data earlier.
      </p>

      <h2 id="sharing">Who else receives it</h2>
      <ul>
        <li><strong>Hostinger</strong> provides the virtual server that hosts the public server, the web app and this website.</li>
        <li>
          <strong>GitHub</strong> hosts the project. Your browser contacts GitHub when the downloads list is loaded and when you download a file. GitHub
          receives your IP address under its own privacy policy. To translate a pipeline, the server reads from GitHub the actions and files the pipeline uses.
        </li>
        <li>
          <strong>An email (SMTP) provider</strong> delivers the password recovery link, and for that receives your email address and the message.
        </li>
        <li>
          <strong>The assistant you connect</strong> receives, through <code>mcp.synapsecloud.dev</code>, what its tools read: details of your cluster and machines, your account
          email, logs and results. Its provider handles them under its own privacy policy. The connector opens a session of its own only after you allow it, keeps it in memory for
          7 days at most, and stores neither the work nor the results. It counts connection attempts by IP address, in memory, for about 15 minutes.
        </li>
        <li>
          <strong>Sentry</strong> (Functional Software, Inc., United States) receives the error and performance reports described above, an international transfer (art. 33 of the
          LGPD).
        </li>
        <li>Your own machines receive the commands, modules and files of the work they run.</li>
        <li>Authorities, when the law or a valid order requires it.</li>
      </ul>
      <p>
        GitHub operates outside Brazil, so using those features involves an international transfer of technical data such as your IP address (art. 33 of the
        LGPD).
      </p>

      <h2 id="rights">Your rights</h2>
      <p>Under art. 18 of the LGPD you can ask to:</p>
      <ul>
        <li>confirm that your data is processed and access it;</li>
        <li>correct incomplete, wrong or outdated data;</li>
        <li>anonymise, block or delete data that is unnecessary, excessive or processed unlawfully;</li>
        <li>receive your data for another provider;</li>
        <li>delete data processed with your consent, and be told about the consequences of refusing or withdrawing consent;</li>
        <li>know who your data was shared with;</li>
        <li>object to processing that breaks the law.</li>
      </ul>
      <p>
        Write to <Email />. You may be asked to show that you control the cluster, for example by writing from the account email. Never send your password or your admin or join token. You can also complain
        to the Brazilian data protection authority (ANPD).
      </p>
      <p>
        General questions can also be raised in the project&apos;s <Issues>GitHub issues</Issues>. Issues are public: do not put personal data or tokens in them.
      </p>

      <h2 id="security">Security</h2>
      <p>
        Use the <code>https://</code> addresses of the public services. Agents sign their requests with their own key. No system is free of risk, and the known limits are in
        the <Link href="/docs/security">security documentation</Link>.
      </p>

      <h2 id="changes">Changes</h2>
      <p>This page is updated when the way data is handled changes. The date at the top shows the latest version.</p>
    </LegalPage>
  );
}
