// Everything the generated SVGs say. Edit here, then run `npm run build`.
// The README text and links live in README.md itself.
//
// Rich text is an array of parts: a plain string, or { accent: 'word' } for the
// serif accent in the mint-to-blue gradient, or { strong: 'text' } for bold.

const gh = (repo) => `github.com/dhanrajgupta2736/${repo}`;

export const hero = {
  status: 'Open to remote internships & Web3 roles',
  statusWhen: 'for 2027',
  hello: ["Hi, I'm ", { strong: 'Dhanraj Gupta' }, ', based in Nashik, India.'],
  headline: [['I build cloud and'], ['Web3 systems that'], [{ accent: 'prove' }, ' they work.']],
  lede: 'I ship security automation, on-chain payment rails and serverless pipelines.',
  site: 'dhanrajgupta.xyz',
  facts: [
    { icon: 'map-pin', text: 'Nashik · IST' },
    { icon: 'graduation-cap', text: 'CGPA 8.1 · Class of 2028' },
    { icon: 'bitcoin', text: 'On-chain since 2020' },
  ],
};

// Recaps of real recorded runs (see each project's README). Lines must fit the
// terminal: about 40 characters. A leading "✓ " is drawn as a check icon.
export const terminal = {
  title: 'proof.log',
  footer: 'verified runs',
  sequences: [
    {
      tab: 'vasuki',
      header: 'vasuki → vasuki-security-lab@main',
      lines: [
        { k: 'RECON', tone: 'blue', v: '3 findings: SQLi, path traversal, IDOR' },
        { k: 'PROOF', tone: 'dim', v: 'baseline 6/11 passing · docker, net off' },
        { k: 'FORGE', tone: 'orange', v: 'patch drafted with OCI Gemini 2.5 Flash' },
        { k: 'SHIELD', tone: 'amber', v: 're-audit clean, no new findings' },
        { k: 'PROOF', tone: 'mint', v: '11/11 passing · 0 regressions' },
        { k: 'HERALD', tone: 'violet', v: '✓ draft PR #14 opened · 1m 38s' },
      ],
      link: 'vasuki-security-lab/pull/14',
    },
    {
      tab: 'x402',
      header: 'quantmesh → POST /api/v1/orchestrate',
      lines: [
        { k: 'CHECK', tone: 'blue', v: '5/5 workers ready before any payment' },
        { k: '402', tone: 'amber', v: 'Payment Required · 0.007 USDC' },
        { k: 'PAY', tone: 'violet', v: 'USDC transfer signed in Lute · Algorand' },
        { k: 'VERIFY', tone: 'dim', v: 'GoPlausible facilitator: valid' },
        { k: '200', tone: 'mint', v: '✓ fused signal, trade setup, receipt' },
      ],
      link: 'qm.dhanrajgupta.xyz',
    },
    {
      tab: 'lambda',
      header: 'pump-short-scanner → aws ap-south-1',
      lines: [
        { k: 'CRON', tone: 'orange', v: 'rate(6h) → λ ranks top 1,000 coins' },
        { k: 'CRON', tone: 'orange', v: 'rate(4h) → λ logs Binance, Bybit, OKX' },
        { k: 'S3', tone: 'blue', v: 'snapshots/ · price, OI, funding rates' },
        { k: 'IAM', tone: 'amber', v: 'get/put/list on one bucket + CloudWatch' },
        { k: 'COST', tone: 'mint', v: '✓ $0.00 a month on the AWS free tier' },
      ],
      link: 'pump-short-scanner',
    },
  ],
};

// Link buttons under the hero. `file` becomes assets/btn-<file>.svg.
export const buttons = [
  { file: 'site', label: 'dhanrajgupta.xyz', icon: 'globe', primary: true, arrow: true },
  { file: 'resume', label: 'Résumé', suffix: 'PDF', icon: 'file-text' },
  { file: 'linkedin', label: 'LinkedIn', icon: 'custom:linkedin' },
  { file: 'x', label: '@0101BTC', icon: 'si:x' },
  { file: 'telegram', label: 'Telegram', icon: 'si:telegram' },
  { file: 'devpost', label: 'Devpost', icon: 'si:devpost' },
  { file: 'email', label: 'Email', icon: 'mail' },
];

// Section headers. `file` becomes assets/section-<file>.svg (+ -light.svg).
export const sections = [
  { file: 'work', index: '01', kicker: 'Proof of work', title: ["Systems I've ", { accent: 'shipped.' }] },
  { file: 'stack', index: '02', kicker: 'Stack', title: ['What I build ', { accent: 'with.' }] },
  { file: 'credentials', index: '03', kicker: 'Credentials', title: ["Don't trust. ", { accent: 'Verify.' }] },
  { file: 'activity', index: '04', kicker: 'Activity', title: ['Block by ', { accent: 'block.' }] },
];

// Featured project cards. `file` becomes assets/project-<file>.svg.
export const featured = [
  {
    file: 'vasuki',
    num: '01',
    accent: 'amber',
    kicker: 'Hack-A-Night 2026 · Team Soul Celestia',
    title: 'VASUKI',
    tagline: 'Autonomous security patching that has to prove its fix.',
    flow: ['Recon', 'Proof', 'Forge', 'Shield', 'Proof', 'Herald'],
    metrics: [
      { value: '4 / 4', label: 'benchmark repos fully passing' },
      { value: '0', label: 'regressions introduced' },
      { value: '1m 38s', label: 'scan to verified PR' },
    ],
    stack: ['FastAPI', 'Docker', 'OCI GenAI', 'LangChain', 'Redis', 'React 19'],
    repo: gh('pvg_vasuki'),
    live: 'vp.dhanrajgupta.xyz',
  },
  {
    file: 'quantmesh',
    num: '02',
    accent: 'violet',
    kicker: "AlgoVerse'26 · Top 35 · Algorand",
    title: 'QuantMesh x402',
    tagline: 'Pay-per-signal DeFi intelligence over HTTP 402.',
    flow: ['POST', '402', 'USDC on Algorand', 'Verify', 'Signal'],
    metrics: [
      { value: '$0.007', label: 'per five-agent signal' },
      { value: '$0.002', label: 'FinBERT sentiment only' },
      { value: '$0', label: 'charged if any agent fails' },
    ],
    stack: ['TypeScript', 'Hono', 'Next.js 16', 'Algorand x402', 'FinBERT', 'AWS EC2'],
    repo: gh('quantmesh-x402'),
    live: 'qm.dhanrajgupta.xyz',
  },
  {
    file: 'scanner',
    num: '03',
    accent: 'orange',
    kicker: 'Serverless · AWS ap-south-1',
    title: 'Pump Short Scanner',
    tagline: 'A 24/7 derivatives logger with a $0.00 monthly bill.',
    flow: ['EventBridge', 'Lambda', 'Exchange APIs', 'S3'],
    metrics: [
      { value: '$0.00', label: 'per month on the free tier' },
      { value: '10', label: 'Lambda runs a day' },
      { value: '28 days', label: 'of forward-test data' },
    ],
    stack: ['Python 3.12', 'AWS Lambda', 'EventBridge', 'S3', 'IAM', 'EC2'],
    repo: gh('pump-short-scanner'),
  },
  {
    file: 'aura',
    num: '04',
    accent: 'cyan',
    kicker: 'Amazon Developer Hackathon · Alexa+',
    title: 'Aura+',
    tagline: 'An MCP server that lets Alexa+ act on its own.',
    flow: ['Alexa+', 'MCP over SSE', 'Amazon Bedrock', '5 tools'],
    metrics: [
      { value: '5', label: 'schema-validated MCP tools' },
      { value: '2', label: 'Bedrock models' },
      { value: '4', label: 'one-click demo scenarios' },
    ],
    stack: ['Node.js', 'MCP', 'JSON-RPC 2.0', 'SSE', 'Amazon Bedrock', 'React'],
    repo: gh('amzndevchalen'),
  },
];

// Stack rows. Icons: "si:slug" (Simple Icons), "custom:name" or a Lucide name.
// `color` overrides the brand colour (used for Lucide stand-ins).
export const stack = [
  {
    title: 'Cloud & DevSecOps',
    blurb: 'Where my projects run',
    icon: 'cloud-cog',
    items: [
      { name: 'AWS', icon: 'cloud', color: '#ff9900' },
      { name: 'Oracle Cloud', icon: 'server', color: '#ff5f4d' },
      { name: 'Google Cloud', icon: 'si:googlecloud' },
      { name: 'Cloudflare', icon: 'si:cloudflare' },
      { name: 'Docker', icon: 'si:docker' },
      { name: 'Linux', icon: 'si:linux' },
      { name: 'Git', icon: 'si:git' },
    ],
  },
  {
    title: 'Web3 & security',
    blurb: 'Chains and safeguards',
    icon: 'shield-check',
    items: [
      { name: 'Algorand · x402', icon: 'si:algorand' },
      { name: 'Avalanche', icon: 'triangle', color: '#e84142' },
      { name: 'Ethereum', icon: 'si:ethereum', color: '#a3b1ff' },
      { name: 'Solidity', icon: 'si:solidity' },
      { name: 'AES-256', icon: 'key-round' },
      { name: 'AST & SAST audits', icon: 'scan-search' },
      { name: 'Sandboxed Docker', icon: 'box' },
      { name: 'Node operations', icon: 'network' },
    ],
  },
  {
    title: 'Languages',
    blurb: 'Typed where it matters',
    icon: 'code-xml',
    items: [
      { name: 'TypeScript', icon: 'si:typescript' },
      { name: 'JavaScript', icon: 'si:javascript' },
      { name: 'Python', icon: 'si:python', color: '#5a9fd4' },
      { name: 'Java', icon: 'si:openjdk' },
      { name: 'Solidity', icon: 'si:solidity' },
      { name: 'SQL', icon: 'database' },
      { name: 'C', icon: 'binary' },
    ],
  },
  {
    title: 'Backend & data',
    blurb: 'APIs, queues and storage',
    icon: 'database',
    items: [
      { name: 'FastAPI', icon: 'si:fastapi' },
      { name: 'Node.js', icon: 'si:nodedotjs' },
      { name: 'Hono', icon: 'si:hono' },
      { name: 'Express', icon: 'si:express' },
      { name: 'Supabase · RLS', icon: 'si:supabase' },
      { name: 'PostgreSQL', icon: 'si:postgresql', color: '#6d8fe8' },
      { name: 'MySQL', icon: 'si:mysql', color: '#5d9ccf' },
      { name: 'Redis', icon: 'si:redis' },
    ],
  },
  {
    title: 'AI & agents',
    blurb: 'Agents that call tools',
    icon: 'bot',
    items: [
      { name: 'Model Context Protocol', icon: 'si:modelcontextprotocol' },
      { name: 'Amazon Bedrock', icon: 'cloud', color: '#01a88d' },
      { name: 'OCI Generative AI', icon: 'server', color: '#ff5f4d' },
      { name: 'Gemini', icon: 'si:googlegemini' },
      { name: 'LangChain', icon: 'si:langchain' },
      { name: 'Hugging Face', icon: 'si:huggingface' },
      { name: 'n8n', icon: 'si:n8n' },
    ],
  },
  {
    title: 'Front end',
    blurb: 'Interfaces for the systems',
    icon: 'panels-top-left',
    items: [
      { name: 'React 19', icon: 'si:react' },
      { name: 'Next.js 16', icon: 'si:nextdotjs' },
      { name: 'Vite', icon: 'si:vite' },
      { name: 'Tailwind CSS', icon: 'si:tailwindcss' },
      { name: 'Vitest', icon: 'si:vitest' },
      { name: 'Electron', icon: 'si:electron', color: '#9feaf9' },
      { name: 'PWA', icon: 'si:pwa', color: '#9b6bff' },
    ],
  },
];

export const credentials = [
  {
    value: 'Top 35',
    accent: 'mint',
    title: "AlgoVerse'26 Web3 Hackathon",
    issuer: 'Algorand × Bharati Vidyapeeth COE, Pune',
    date: 'Aug 2026',
    detail: 'QuantMesh x402',
    verifiable: true,
  },
  {
    value: 'Top 400',
    accent: 'blue',
    title: 'PromptWars Virtual Challenge 2',
    issuer: 'Google for Developers × Hack2Skill',
    date: 'Aug 2026',
    detail: 'ElectionIQ',
    verifiable: true,
  },
  {
    value: 'Team lead',
    accent: 'violet',
    title: 'Smart India Hackathon 2026',
    issuer: 'Internal round nomination, Sandip University',
    date: '2026',
    detail: 'Team BlockSentinel',
  },
  {
    value: '83.16%',
    accent: 'amber',
    title: 'TCS iON NQT (IT)',
    issuer: 'Advanced quantitative & reasoning ability',
    date: 'Oct 2026',
    detail: '72.05% overall',
  },
];

export const contact = {
  index: '05',
  kicker: 'Contact',
  title: ["Let's build something ", { accent: 'verifiable.' }],
  sub: 'Open to remote internships & Web3 roles for 2027.',
  meta: 'Nashik, India · IST (UTC+5:30)',
  cta: 'Say hello',
  email: 'dhanrajgupta2736@gmail.com',
};
