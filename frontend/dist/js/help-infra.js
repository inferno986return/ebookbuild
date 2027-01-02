// Dedicated Infrastructure, VCS, Storage, Backups, Cloud & SME IT Chapters
// 100% table-free, Bibis-Go list/card-first style with copyable command recipes.

export function renderInfraSection(secId, { kvList, callout, codeBlock, quoteBlock, docFigure }) {
  switch (secId) {
    case 'markdown-vcs-101':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">📝 Markdown 101 — Plain-Text Authoring for Books &amp; Docs</h3>
            <span class="lib-val-pill clean">CommonMark · GFM · Pandoc</span>
          </div>
          <p class="help-p">Created in 2004 by <strong>John Gruber</strong> of <strong>Daring Fireball</strong> (<code>daringfireball.net</code>) with substantial syntax collaboration and early tooling (including <code>html2text</code>) from the late <strong>Aaron Swartz</strong>, <strong>Markdown</strong> lets authors draft clean, structured prose in future-proof UTF-8 plain text without drowning in word-processor binary bloat or hand-typing angle brackets on every paragraph. In Ebookbuild Studio, you can draft in Markdown with live preview, GDocs-style GFM table insertion (<code>Ctrl+Alt+T</code>), casual ad-hoc scratch files (<code>Ctrl+Alt+N</code>), and one-click conversion into strict Motley Press EPUB 3 XHTML.</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
            <button type="button" class="small-btn btn-primary" data-help-url="https://daringfireball.net/projects/markdown/">🔥 Daring Fireball — Original Markdown Spec ↗</button>
            <button type="button" class="small-btn" data-help-url="https://commonmark.org/">📘 CommonMark Spec ↗</button>
            <button type="button" class="small-btn" data-help-url="https://archive.org/details/GuerillaOpenAccessManifesto">📜 Aaron Swartz — Guerilla Open Access Manifesto ↗</button>
          </div>
          ${docFigure?.('assets/docs/Markdown-mark.svg', 'Official Markdown Mark (CC0)', 'The clean vector Markdown mark designed by Dustin Curtis — now ubiquitous across documentation, static sites, GitHub, and plain-text book authoring.', 'Author: Dustin Curtis · Source: Wikimedia Commons (File:Markdown-mark.svg) · Licence: CC0 Public Domain.', false, '72px') || ''}
          ${callout('note', 'In Memory of Aaron Swartz (1986–2013) — Freeing Knowledge Is the Whole Point of E-Books', 'Markdown’s co-architect <strong>Aaron Swartz</strong> (rest his soul) was one of the great young builders of the open web: co-author of <strong>RSS 1.0</strong> at age 14, key contributor to <strong>Creative Commons</strong> and the <strong>Open Library</strong> at Archive.org, early architect of Reddit, and John Gruber’s primary collaborator shaping Markdown into a joyful human-readable format.<br/><br/>In 2011, Aaron downloaded academic journal articles from <strong>JSTOR</strong> via MIT’s campus network — publicly funded scholarship locked behind rent-seeking paywalls — hoping to make human knowledge freely accessible to everyone. Even after JSTOR itself declined to press charges, federal prosecutors pursued him relentlessly under the Computer Fraud and Abuse Act with threats of up to 35 years in prison and $1 million in fines. Crushed by the prosecutorial overreach, Aaron took his own life on <strong>11 January 2013</strong> at age 26.<br/><br/>His conviction remains the beating heart of independent publishing, public-domain restoration, and DRM-free e-books: <strong>he simply wanted to make knowledge more widely available — and isn’t that the whole point of e-books?</strong>')}
          ${docFigure?.('assets/docs/Aaron_Swartz_portrait.jpg', 'Aaron Swartz (1986–2013)', 'Aaron Swartz — co-architect of Markdown, Creative Commons contributor, Open Library pioneer, and fearless advocate for open access to human knowledge (1986–2013).', 'Author: Sage Ross / Wikimedia Commons (File:Aaron Swartz profile.jpg) · Licence: CC BY 2.0.', true, '210px') || ''}
          ${kvList([
            { title: 'Core Markdown Dialects', badge: 'Know Your Flavour', badgeClass: 'clean', body: '• <strong>CommonMark:</strong> The strict, unambiguous baseline specification for headings, lists, emphasis, links, images, and code blocks.<br/>• <strong>GFM (GitHub Flavored Markdown):</strong> Adds pipe tables, task checklists (<code>- [x]</code>), strikethrough (<code>~~text~~</code>), and autolinks — ideal for READMEs, changelogs, and Studio notes.<br/>• <strong>Pandoc / MultiMarkdown:</strong> Adds book-publishing extras like footnotes (<code>[^1]</code>), YAML frontmatter, citations (<code>[@key]</code>), and smart typography.' },
            { title: 'When to Use Markdown vs. Direct XHTML in Studio', badge: 'Editorial Workflow', body: 'Draft essays, READMEs, <code>bibliography.md</code>, front-matter notes, and first drafts in <strong>Markdown</strong> for speed; convert and polish final print/e-book chapters in strict <strong>EPUB 3 XHTML</strong> when you need fine semantic classes, <code>xml:lang</code> tags, drop caps, fleurons, MathML, or intricate CSS layout.' },
          ])}
          ${codeBlock('Markdown 101 Quick Cheat Sheet (CommonMark + GFM + Footnotes)', 'markdown', `# Chapter 1: Heading Level 1
## Section Heading (H2)

Standard paragraph with *italic*, **bold**, ***bold italic***, and \`inline code\`.

> Blockquote for epigraphs, letters, or primary-source excerpts.

- Bullet list item one
- Bullet list item two
  - Nested sub-item

1. Ordered step one
2. Ordered step two

- [x] Completed checklist task (GFM)
- [ ] Pending proofing task

[Clickable Link](https://example.org) · ![Alt Text](images/plate1.jpg)

| Column 1 | Column 2 |
| --- | --- |
| Row 1 | Row 1 Col 2 |

Footnote reference[^1].
[^1]: Primary-source archival citation.`)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🌿 Git 101 — Distributed Version Control for Manuscripts &amp; Code</h3>
            <span class="lib-val-pill clean">Native in Studio Shell &amp; Git Tab</span>
          </div>
          <p class="help-p">Created by <strong>Linus Torvalds</strong> in 2005 for the Linux kernel, <strong>Git</strong> is the global industry standard distributed version control system (DVCS). Before Git, teams (such as at Oxford eBooks) simply mounted shared folders over <strong>SMB</strong> and altered e-book projects directly in File Explorer — workable for a solo editor, but Git records every alteration, prevents accidental overwrites, and is built for clean collaboration. Git shines for e-books because text/XHTML files are small (well below Git’s ~50 MB large-file friction point) and projects rarely depend on empty folders.</p>
          ${callout('best', 'The Filing Cabinet Metaphor — Understanding Git in 30 Seconds', 'The easiest way to picture Git is as an office <strong>filing cabinet</strong>:<br/>• <strong>Repository:</strong> The filing cabinet itself (covering the entire book folder and its history).<br/>• <strong>Branch:</strong> Each drawer inside the cabinet (defaulting to <code>master</code> or <code>main</code>).<br/>• <strong>Pull:</strong> Pulling a drawer open to bring the latest server copy onto your machine.<br/>• <strong>Commit:</strong> Making your edits in the drawer and logging a titled summary note (with optional longer description) in the log.<br/>• <strong>Push:</strong> Pushing the drawer shut to send your recorded commits back to the Git server.<br/>• <strong>Pull Request (PR):</strong> When a colleague asks permission to add or alter files inside another office worker’s filing cabinet!')}
          ${docFigure?.('assets/docs/Git-Logo-2Color.png', 'Official Git Logo', 'Git distributed version control logo — designed by Jason Long.', 'Author: Jason Long · Source: git-scm.com / Wikimedia Commons · Licence: CC BY 3.0.') || ''}
          ${docFigure?.('assets/docs/LinuxCon_Europe_Linus_Torvalds_03.jpg', 'Linus Torvalds at LinuxCon Europe', 'Linus Torvalds — creator of both the Linux kernel and Git (2005).', 'Source: Wikimedia Commons (File:LinuxCon_Europe_Linus_Torvalds_03.jpg) · Licence: CC BY-SA 2.0.', true) || ''}
          ${kvList([
            { title: 'The 3 Areas of Git &amp; Core Hosting / Self-Hosting Options', badge: 'Mental Model &amp; Hosts', badgeClass: 'clean', body: '<strong>1. Working Directory</strong> (files you edit) → <code>git add</code> → <strong>2. Staging Area / Index</strong> → <code>git commit</code> → <strong>3. Local Repository (<code>.git/</code>)</strong> → <code>git push</code> → <strong>Remote Host</strong>.<br/>• <strong>Hosted Services:</strong> <strong>GitHub</strong>, <strong>GitLab</strong>, and <strong>Bitbucket</strong>.<br/>• <strong>Self-Hosted Servers (Full Control):</strong> <strong>Forgejo / Gitea</strong>, <strong>Gogs</strong>, <strong>Bonobo Git Server</strong> (Windows/IIS), or self-hosted <strong>GitLab</strong>.' },
            { title: 'Git Clients — GitHub Desktop, GitKraken &amp; Built-In Studio Shell', badge: 'Beginner-Friendly GUIs', badgeClass: 'clean', body: '• <strong>GitHub Desktop (Free &amp; Open Source):</strong> Official Windows &amp; macOS builds (plus community Debian/Fedora/AppImage Linux ports); connects seamlessly to GitHub (<code>File → Clone repository…</code> / <code>Ctrl+Shift+O</code>) and also works with GitLab, Bitbucket, and self-hosted Git servers.<br/>• <strong>GitKraken:</strong> Gorgeous cross-platform UI (Windows, macOS, Ubuntu; commercial use requires a paid annual licence).<br/>• <strong>Ebookbuild Studio:</strong> Includes both a visual <strong>Git &amp; Diff SCM tab</strong> AND the interactive <strong>❯_ Shell (<code>Ctrl+&#96;</code>)</strong> for instant CLI commands.' },
            { title: 'Step-by-Step: Cloning from GitHub with GitHub Desktop', badge: '4 Easy Steps', badgeClass: 'clean', body: '<strong>1.</strong> Open GitHub Desktop and go to <strong>File → Clone repository…</strong> (<code>Ctrl+Shift+O</code>).<br/><strong>2.</strong> Select the <strong>GitHub.com</strong> tab (default) and click <strong>Sign in</strong>.<br/><strong>3.</strong> Sign in to your GitHub account.<br/><strong>4.</strong> Choose the repository to clone and your local folder (defaults to <code>Documents/GitHub</code>).' },
            { title: 'Step-by-Step: Cloning from GitLab with GitHub Desktop (SSH Key Setup)', badge: '5 Steps · GitLab', body: '<strong>1.</strong> Log into <strong>GitLab.com</strong> in your browser, open your repository, and copy its clone URL.<br/><strong>2.</strong> Generate an SSH key in Git Bash / Terminal: <code>ssh-keygen -t rsa -C "your.email@example.com" -b 4096</code> (or modern <code>-t ed25519</code>) and save your key pair (creating a <code>.pub</code> public file).<br/><strong>3.</strong> In GitLab → <strong>Settings → SSH Keys</strong>, paste the contents of the <code>.pub</code> file (starting with <code>ssh-rsa</code> or <code>ssh-ed25519</code>) and give it a recognisable name.<br/><strong>4.</strong> In GitHub Desktop go to <strong>File → Clone repository…</strong> (<code>Ctrl+Shift+O</code>) → select the <strong>URL</strong> tab and paste your GitLab link.<br/><strong>5.</strong> Sign in to GitLab and pick your local folder (e.g. rename the default <code>Documents/GitHub</code> path to <code>Documents/GitLab</code> to stay organised!).' },
            { title: 'Step-by-Step: Committing &amp; Pushing in GitHub Desktop', badge: 'Daily Workflow', badgeClass: 'clean', body: '<strong>1.</strong> Tick the changed files to commit and confirm the active branch (leave as <code>master</code>/<code>main</code> if unsure).<br/><strong>2.</strong> Write a concise commit summary title (plus an optional longer description for development notes).<br/><strong>3.</strong> Click <strong>Commit</strong> and then <strong>Push origin</strong>.<br/><strong>4.</strong> Open the <strong>History</strong> tab to verify your colour-coded commit landed cleanly!' },
            { title: 'Publishing Best Practices with Git', badge: 'Book Craft', body: '• Keep text sources (XHTML, CSS, Markdown, <code>metadata.json</code>, ONIX XML) in Git for microscopic colour-coded diffs.<br/>• Add giant raw >50 MB TIFF/RAW scans or build artefacts to <code>.gitignore</code> (store on NAS/LFS) so your repo stays fast and nimble.' },
          ])}
          ${codeBlock('Everyday Git Commands (Run Directly Inside Studio Shell · Ctrl+`)', 'bash', `git init                          # Initialise a new Git repository
git status                        # Inspect modified & untracked files
git diff                          # Review line-by-line edits before staging
git add chapter1.xhtml styles/    # Stage specific files
git commit -m "Proof Ch. 1"       # Record permanent snapshot
git log -n 10 --oneline --graph   # Compact visual commit history
git branch 2nd-edition            # Create a parallel edition branch
git switch 2nd-edition            # Switch branches cleanly
git pull && git push              # Sync with GitHub / self-hosted remote`)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🦴 Fossil 101 — Single-File SQLite DVCS by the Creator of SQLite</h3>
            <span class="lib-val-pill clean">Supported in Studio Shell ✓</span>
          </div>
          <p class="help-p">Created by <strong>D. Richard Hipp</strong> (the creator of <strong>SQLite</strong>, which powers Ebookbuild Studio itself!), <strong>Fossil</strong> is a self-contained, zero-dependency distributed VCS designed as an all-in-one archival workshop. Instead of thousands of loose files inside <code>.git/</code>, an entire Fossil repository lives inside <strong>one single, rock-solid SQLite database file</strong> (<code>my-book.fossil</code>) — and includes a built-in web UI, wiki, errata/bug tracker, forum, and technical notes right inside the binary!</p>
          ${kvList([
            { title: 'Why Independent Publishers &amp; Archivists Fall in Love with Fossil', badge: 'All-in-One Archive', badgeClass: 'clean', body: '• <strong>One Portable SQLite File:</strong> Back up your entire book history + editorial wiki + errata tickets simply by copying <code>book.fossil</code> to your NAS, USB drive, or cloud.<br/>• <strong>Instant Local Web UI (<code>fossil ui</code>):</strong> Launch a full browser dashboard (timeline, visual diffs, wiki, errata tracker) locally with zero Docker, Node, or GitHub account needed.<br/>• <strong>Built-In Autosync:</strong> Commits automatically sync with your central server/NAS (configurable) — avoiding the accidental “forgot to push” trap.<br/>• <strong>Strict Archival Integrity:</strong> Fossil discourages destructive history rewriting (<code>rebase --force</code>), preserving an honest, auditable record of how an edition evolved.' },
            { title: 'Git vs. Fossil — Juxtaposing the Old &amp; New Publishing Tech Stack', badge: 'Old SMB/NAS ↔ Git ↔ Fossil', badgeClass: 'warn', body: '• <strong>Old-School Stack (SMB → RAID 1 NAS):</strong> Dead-simple shared network drive (<code>\\\\nas\\books</code>); great for giant scans, PDFs, and raw assets, but offers <em>no</em> line-level diff history or commit messages unless paired with VCS or ZFS snapshots.<br/>• <strong>Modern Git Stack (Git + GitHub/Forgejo):</strong> Unbeatable ecosystem, IDE integrations, pull requests, and CI/CD — ideal for public repos, collaborative coding, and GitHub Desktop.<br/>• <strong>Self-Contained Fossil Stack (Fossil + SQLite + NAS/NFS):</strong> Brilliant for solo authors, private archival books, and 50-year longevity — one binary, one SQLite file, zero external SaaS.<br/>• <strong>Ebookbuild Studio’s Answer:</strong> You don’t have to choose! Studio’s built-in <strong>❯_ Shell (<code>Ctrl+\`</code>)</strong> and file browser work across <strong>SMB/UNC shares, NFS mounts, Git repos, AND Fossil checkouts</strong> side by side!' },
          ])}
          ${codeBlock('Fossil 101 Quick-Start Commands (Run Inside Studio Shell · Ctrl+`)', 'bash', `# 1. Create a single-file Fossil repository (e.g. on your NAS or local folder)
fossil init my-book.fossil

# 2. Open a working checkout in your project folder (creates .fslckout / _FOSSIL_)
cd my-book-project
fossil open ../my-book.fossil

# 3. Track files, inspect status, and commit
fossil addremove
fossil status
fossil changes
fossil commit -m "Initial EPUB 3.3 draft and stylesheet"

# 4. View history or launch the built-in web UI (wiki, errata tracker, timeline!)
fossil timeline -n 15
fossil ui

# 5. Sync with a remote Fossil server (or self-hosted Linux/Windows box)
fossil sync https://fossil.yourpress.org/my-book`)}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="small-btn btn-primary" data-help-url="https://fossil-scm.org/">🦴 Official Fossil SCM ↗</button>
            <button type="button" class="small-btn" data-help-url="https://fossil-scm.org/home/doc/trunk/www/fossil-v-git.wiki">⚖ Fossil vs. Git (Official) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://git-scm.com/book/en/v2">📘 Pro Git Book (Free) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://docs.github.com/en/get-started/using-git">🎓 GitHub Learn Git ↗</button>
            <button type="button" class="small-btn" data-help-url="https://about.gitlab.com/images/press/git-cheat-sheet.pdf">📋 GitLab Git Cheat Sheet ↗</button>
            <button type="button" class="small-btn" data-help-url="https://backlog.com/blog/git-vs-svn-version-control-system/">⚖ Git vs. SVN (Backlog) ↗</button>
            <button type="button" class="small-btn" data-help-url="https://en.wikipedia.org/wiki/Git">📖 Wikipedia: Git ↗</button>
            <button type="button" class="small-btn" data-help-url="https://commonmark.org/help/">📝 CommonMark 10-Min Tutorial ↗</button>
          </div>
        </div>
      `;

    case 'storage-backups-101':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🖧 SMB/CIFS 101, NFS 101 &amp; Self-Hosting (Windows Server vs. Linux Server)</h3>
            <span class="lib-val-pill clean">LAN · NAS · RAID 1 · Hybrid Self-Host</span>
          </div>
          <p class="help-p">Every serious independent press accumulates gigabytes of raw book scans, 600 DPI TIFF plates, archival PDFs, font libraries, SQLite databases, and Git/Fossil repositories. Knowing how network storage protocols and local servers complement the cloud keeps your studio fast, sovereign, and resilient.</p>
          ${kvList([
            { title: 'SMB / CIFS 101 (Server Message Block · TCP Port 445)', badge: 'Windows / macOS / Linux NAS', badgeClass: 'clean', body: 'The universal LAN file-sharing protocol built natively into Windows (<code>\\\\nas\\books</code>), macOS (<code>smb://nas/books</code>), and Linux via <strong>Samba</strong> (plus Synology, QNAP, and TrueNAS).<br/>• <strong>Security Rule:</strong> Always <strong>disable SMBv1 / legacy CIFS</strong> (vulnerable to WannaCry / EternalBlue) and enforce <strong>SMB 3.0+ with transport encryption &amp; signing</strong>.<br/>• <strong>Never expose port 445 directly to the public internet!</strong> Access your home/office NAS remotely only over a WireGuard / Tailscale VPN.' },
            { title: 'NFS 101 (Network File System · TCP/UDP Port 2049)', badge: 'Linux / Unix / macOS Native', badgeClass: 'clean', body: 'Originally built by Sun Microsystems for Unix/Linux networks, <strong>NFS</strong> offers lightweight, low-overhead POSIX file sharing (preserving Unix permissions and symlinks cleanly).<br/>• <strong>NFSv3 vs. NFSv4:</strong> Prefer <strong>NFSv4 / v4.1+</strong> — it consolidates traffic onto a single firewall-friendly TCP port (2049), improves file locking, and supports Kerberos authentication.<br/>• <strong>When to pick NFS vs. SMB:</strong> Use <strong>SMB 3</strong> for Windows/WSL desktops &amp; mixed-OS offices; use <strong>NFSv4</strong> for Linux servers, Proxmox VMs, Docker hosts, and high-throughput Linux/macOS asset mounts.' },
            { title: 'RAID 1 (Mirroring) on a NAS — Great Uptime, NEVER a Backup!', badge: 'Critical Distinction!', badgeClass: 'err', body: 'A 2-bay NAS in <strong>RAID 1</strong> mirrors every byte simultaneously across two disks so if Drive A dies suddenly, Drive B keeps serving your book files without downtime. <strong>HOWEVER: RAID is availability, NOT a backup!</strong> If you accidentally delete a chapter, corrupt a database, suffer ransomware, or lose the building to fire/theft, RAID 1 faithfully destroys <em>both</em> disks in the same millisecond.' },
            { title: 'RAID 101 — Getting 2 or More Hard Drives Working in Tandem', badge: 'RAID 0 · 1 · 5 · 6 · 10', badgeClass: 'clean', body: '<strong>RAID</strong> (<em>Redundant Array of Independent Disks</em>) combines two or more physical drives into one logical volume for performance, capacity, or hardware fault tolerance:<br/>• <strong>RAID 0 (Striping · 2+ drives · Redundancy: 0):</strong> Splits data across disks for speed and full combined capacity — <em>zero redundancy</em>; if a single drive dies, the entire array is lost.<br/>• <strong>RAID 1 (Mirroring · 2+ drives · Min Redundancy: 1 drive):</strong> Identical mirror copy across drives (50% usable capacity on 2 bays) — the classic, simple, reliable choice for a 2-bay micropublisher NAS.<br/>• <strong>RAID 5 (Single Parity · 3+ drives · Fault Tolerance: 1 drive):</strong> Stripes data + distributed parity (<code>N−1</code> usable capacity); survives 1 drive failure, though long rebuilds on giant 12–20 TB HDDs carry secondary-failure risk.<br/>• <strong>RAID 6 (Dual Parity · 4+ drives · Fault Tolerance: 2 drives):</strong> Stripes data + dual parity (<code>N−2</code> usable capacity); survives <em>two</em> simultaneous drive failures — great for large archival media NAS boxes.<br/>• <strong>RAID 10 / 1+0 (Striped Mirrors · Min 4 drives · Production Server Standard!):</strong> Mirrors pairs of drives and stripes across them (50% usable capacity) — delivers fast random I/O and rapid rebuilds, making <strong>RAID 10 the standard in most business &amp; database servers</strong>!' },
            { title: 'Windows Server vs. Linux Server for Self-Hosting (Alongside the Cloud)', badge: 'Self-Host + Cloud Hybrid · DNS &amp; DHCP', body: '• <strong>Core Small-Business Server Roles:</strong> Beyond SMB/NFS file storage, a local small-business server commonly handles internal <strong>DNS</strong> (resolving friendly names like <code>nas.press.local</code> + optional Pi-hole/Unbound ad &amp; malware blocking) and <strong>DHCP</strong> (automatically leasing LAN IP addresses, gateways, and fixed reservations for workstations, NAS boxes, printers, and scanners).<br/>• <strong>Windows Server (2022 / 2025):</strong> First-class Active Directory, integrated Windows <strong>DNS &amp; DHCP Server</strong>, Group Policy, native NTFS/SMB, Hyper-V, and seamless Windows workstation integration — <em>trade-off:</em> pricey OS + Client Access Licence (CAL) costs and higher RAM/patch overhead for a 1–5 person press.<br/>• <strong>Linux Server (Debian, Ubuntu LTS, TrueNAS SCALE, Proxmox VE):</strong> Zero licensing/CAL fees, rock-solid ZFS snapshots, native <strong>Samba (SMB 3)</strong> + <strong>NFSv4</strong>, lightweight <strong>dnsmasq / BIND9 / ISC Kea</strong> (DNS + DHCP), and runs <strong>Fossil</strong>, <strong>Forgejo/Gitea</strong>, Nextcloud, and encrypted off-site sync jobs effortlessly on modest hardware.<br/>• <strong>Sweet Spot for Micropublishers:</strong> Pair a quiet Linux/TrueNAS/Synology RAID 1 NAS on your LAN (fast SMB/NFS + ZFS snapshots + local Fossil/Git mirrors) with <strong>layered cloud storage</strong> off-site!' },
          ])}
          ${docFigure?.('assets/docs/RAID_10_diagram.svg', 'RAID 10 (Striped Mirrors) Architecture Diagram', 'RAID 10 (1+0) stripes data across mirrored pairs of drives (minimum 4 disks) — combining fast performance with rapid mirror rebuilds, making it the server room standard.', 'Author: Colin Burnett · Source: Wikimedia Commons (File:RAID 10.svg) · Licence: CC BY-SA 3.0.', false, '220px') || ''}
          ${codeBlock('Quick Network Mount & Samba/NFS Reference', 'bash', `# Windows (PowerShell / CMD) — Mount SMB 3 NAS share as drive Z:
net use Z: \\\\192.168.1.50\\publishing /persistent:yes

# Linux — Mount NFSv4 share cleanly
sudo mount -t nfs4 192.168.1.50:/mnt/tank/publishing /mnt/nas-books

# Linux — Mount SMB 3 share cleanly (cifs-utils)
sudo mount -t cifs //192.168.1.50/publishing /mnt/nas-books -o credentials=/etc/smb-creds,vers=3.0

# Example /etc/exports entry on a Linux NFSv4 server (LAN subnet only!)
/srv/publishing 192.168.1.0/24(rw,sync,no_subtree_check)`)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">💾 Backups 101 — Types, RTO/RPO, 3-2-1-1-0 &amp; Multi-Cloud Layering</h3>
            <span class="lib-val-pill clean">Zero Single Points of Failure</span>
          </div>
          ${docFigure?.('assets/docs/Backup_321_multicloud.svg', '3-2-1-1-0 Backup and Layered Multi-Cloud Diagram', 'Motley Press layered multi-cloud & 3-2-1-1-0 backup stack: Workstation SSD + LAN RAID 1 NAS + independent layered clouds + air-gapped offline copy.', 'Illustration: Ebookbuild Studio · Licence: CC0 1.0 Public Domain.', true) || ''}
          ${callout('warn', 'Schrödinger’s Backup Law', 'An untested backup simultaneously exists and does not exist — until the day your disk dies and you try to restore it. Test restoring a real folder or <code>studio.db</code> at least once per quarter!')}
          ${kvList([
            { title: 'The 5 Backup Types Explained', badge: 'Know What You Run', badgeClass: 'clean', body: '• <strong>Full Backup:</strong> Complete standalone copy of all data — fastest to restore, slowest/largest to write.<br/>• <strong>Incremental Backup:</strong> Copies only blocks changed since the <em>last backup of any kind</em> — tiny &amp; fast daily runs; needs the last Full + every incremental link in the chain (modern deduplicating tools like <strong>restic</strong> / <strong>BorgBackup</strong> handle this cleanly).<br/>• <strong>Differential Backup:</strong> Copies everything changed since the <em>last Full backup</em> — larger over the week, but restores from just 2 pieces (last Full + latest Differential).<br/>• <strong>Copy-on-Write Snapshots (ZFS / Btrfs / Windows VSS):</strong> Instant, space-efficient point-in-time rollbacks on your NAS — brilliant first defence against accidental edits or ransomware!<br/>• <strong>Cloud Sync (OneDrive / Google Drive / Dropbox):</strong> <em>Convenience sync, NOT a complete backup!</em> Deletion syncs everywhere unless backed by immutable versioning &amp; separate offline backups.' },
            { title: 'RTO vs. RPO — Measuring Disaster Recovery Honestly', badge: 'Recovery Math', body: '• <strong>RPO (Recovery Point Objective — “How much work can I afford to lose?”):</strong> If you back up once every 24 hours, your RPO is <strong>24 hours</strong> of lost writing/typesetting. With Git/Fossil commits + hourly NAS snapshots, your RPO drops to <strong>minutes</strong>.<br/>• <strong>RTO (Recovery Time Objective — “How fast must I be back working?”):</strong> How long it takes to rebuild a laptop, re-download 50 GB of archival TIFFs, and resume shipping books (e.g. 2 hours from local NAS vs. 2 days from slow cold cloud archive).' },
            { title: 'The 3-2-1 (and Modern 3-2-1-1-0) Backup Rule', badge: 'Gold Standard', badgeClass: 'clean', body: '• <strong>3</strong> total copies of your data (1 live working copy + 2 independent backups).<br/>• <strong>2</strong> different storage media/tiers (e.g. workstation NVMe SSD + RAID 1 NAS / external HDD).<br/>• <strong>1</strong> copy stored <strong>off-site</strong> (cloud or physically separate building against fire/flood/theft).<br/>• <strong>+1</strong> <strong>immutable / air-gapped</strong> copy (ransomware cannot encrypt an unplugged USB drive or Object-Lock cloud bucket!).<br/>• <strong>0</strong> errors after automated checksum / restore verification.' },
            { title: 'Layering Multiple Cloud Services (Motley Press Multi-Cloud Approach)', badge: 'No Cloud SPOF!', badgeClass: 'clean', body: 'Cloud providers suffer outages, billing glitches, and false-positive automated account bans (which can lock you out of everything overnight!). <strong>Layering multiple independent cloud services</strong> eliminates any single cloud vendor as a Single Point of Failure:<br/>• <strong>Layer 1 (Local LAN):</strong> Workstation + local <strong>RAID 1 NAS (SMB/NFS)</strong> + Studio <code>VACUUM INTO</code> SQLite snapshots.<br/>• <strong>Layer 2 (Versioned Code/Manuscripts):</strong> <strong>Git</strong> (GitHub / Forgejo) + <strong>Fossil</strong> single-file SQLite mirror.<br/>• <strong>Layer 3 (Primary Productivity Cloud):</strong> <strong>Microsoft 365 OneDrive / SharePoint</strong> (with version history) or <strong>Google Drive</strong>.<br/>• <strong>Layer 4 (Independent Encrypted Off-Site Archive):</strong> A completely separate cloud provider (e.g. <strong>Backblaze B2</strong>, <strong>Proton Drive</strong>, <strong>Wasabi/S3</strong>, or <strong>Hetzner Storage Box</strong>) fed via client-side encrypted <strong>restic</strong> or <strong>rclone</strong> — plus a quarterly unplugged external SSD!' },
          ])}
        </div>
      `;

    case 'cloud-smb-it-101':
      return `
        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">☁ Cloud 101, Shared Responsibility, Data Privacy &amp; Small Business IT (ITILv5)</h3>
            <span class="lib-val-pill clean">SME Cloud Strategy · ITILv5 · Privacy</span>
          </div>
          <p class="help-p">“The cloud” is simply someone else’s professionally cooled, redundant datacentre rented on-demand. For <strong>SMEs and independent micropublishers</strong>, leveraging cloud services removes massive upfront server CAPEX, gives instant enterprise-grade email deliverability (SPF/DKIM/DMARC), and lets a 2-person press operate globally — <em>provided</em> you understand where the cloud provider’s duty ends and yours begins.</p>
          ${kvList([
            { title: 'IaaS · PaaS · SaaS in 30 Seconds', badge: 'Cloud Layers', body: '• <strong>IaaS (Infrastructure):</strong> Rent virtual servers/disks/buckets (AWS EC2/S3, Azure VM, Hetzner, Backblaze B2) — you patch the OS.<br/>• <strong>PaaS (Platform):</strong> Rent managed databases/app hosting without OS patching.<br/>• <strong>SaaS (Software):</strong> Ready-to-use apps (Microsoft 365, Google Workspace, Payhip, BookFunnel) — lowest admin burden for small presses.' },
            { title: 'The Shared Responsibility Model (Critical!)', badge: 'Security OF vs. IN the Cloud', badgeClass: 'warn', body: 'Cloud vendors are responsible for security <strong>OF</strong> the cloud (physical datacentres, power, hypervisors, network hardware). <strong>YOU remain legally and operationally responsible for security IN the cloud:</strong> strong <strong>MFA / hardware passkeys</strong>, user offboarding, sharing permissions, endpoint encryption, <strong>independent backups</strong> (neither Microsoft nor Google guarantees recovery if your account is compromised or purged!), and <strong>UK/EU GDPR data privacy</strong> (knowing which jurisdiction stores your reader/author PII and encrypting sensitive archives client-side before upload).' },
            { title: 'Small Business IT 101 &amp; ITILv5 Alignment', badge: 'Calm SME Operations', badgeClass: 'clean', body: 'Apply <strong>ITILv5</strong> pragmatically without enterprise bureaucracy:<br/>• <strong>Identity First:</strong> Custom domain email (never <code>@gmail.com</code> for a press!), phishing-resistant MFA on every admin &amp; storefront login, dedicated password manager (Bitwarden / KeePassXC).<br/>• <strong>Standardised Endpoints &amp; Patching:</strong> Full-disk encryption (BitLocker / FileVault / LUKS), automatic OS updates, least-privilege daily user accounts, UK Cyber Essentials baseline.<br/>• <strong>Service &amp; Incident Hygiene:</strong> Log changes, software licences, domain renewals, and IT incidents inside Studio’s <strong>CRM → Business &amp; ITILv5</strong> tab so nothing expires silently.' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🏢 Microsoft 365 (incl. 2026 Outages) vs. Google Workspace — Honest Publisher Breakdown</h3>
            <span class="lib-val-pill warn">Plans &amp; Pricing Subject to Change</span>
          </div>
          <p class="help-p">Both platforms are powerhouse SME productivity suites, and both have trade-offs. <em>Note: Microsoft and Google regularly revise plan names, AI/Copilot bundles, storage caps, and pricing — always verify current tiers before committing.</em></p>
          ${callout('best', 'Studio Editorial Verdict: Why Microsoft 365 Still Edges Ahead for Publishing', 'Despite Microsoft’s frustrating <strong>2026 cloud/Exchange/Teams/Entra outages</strong> and busy admin portals, <strong>Microsoft 365 remains the stronger core suite for most independent authors and micropublishers</strong> because Business Standard/Premium bundle the <strong>latest desktop Microsoft Office apps right alongside business email</strong>:<br/>• <strong>Excel is unbeatable</strong> for advanced royalty accounting, ISBN/ONIX SKU tables, Power Query, pivot tables, and financial modelling.<br/>• <strong>Word remains deep &amp; industry-standard</strong> — freelance copy-editors, literary agents, and print/editorial workflows still overwhelmingly rely on Word’s native Styles, Footnotes/Endnotes, and Track Changes.<br/>• Pair M365 with <strong>offline local backups + a second cloud layer</strong> so a 2026-style M365 outage never halts your publishing day!')}
          ${kvList([
            { title: 'Microsoft 365 Plans (Subject to Change)', badge: 'Desktop Office + Email', badgeClass: 'clean', body: '• <strong>Exchange Online (Plan 1 / Plan 2):</strong> Lean business email &amp; calendar only (50 GB / 100 GB mailboxes, free shared mailboxes like <code>rights@</code>) — ideal if you already own standalone Office or only need rock-solid domain email.<br/>• <strong>M365 Business Basic:</strong> Web &amp; mobile Office apps + Exchange + Teams + 1 TB OneDrive (no desktop Office installs).<br/>• <strong>M365 Business Standard (Publisher Sweet Spot):</strong> Everything in Basic <strong>plus full installed desktop Word, Excel, PowerPoint, Outlook</strong> (up to 5 devices per user) + Clipchamp/Loop.<br/>• <strong>M365 Business Premium (Best for Teams &amp; Governance):</strong> Adds <strong>Microsoft Intune</strong>, <strong>Microsoft Purview</strong>, <strong>Defender for Business</strong>, and Entra ID P1 (Conditional Access) — ideal once you have 2+ staff or strict GDPR/Cyber Essentials needs.' },
            { title: 'What M365 Business Premium Adds: Microsoft Intune &amp; Microsoft Purview', badge: 'MDM · DLP · Sensitivity Labels', badgeClass: 'clean', body: '• <strong>Microsoft Intune (Endpoint &amp; Mobile Device Management — MDM/MAM):</strong> Centrally secures and configures Windows, macOS, iOS, and Android devices — enforcing automatic <strong>BitLocker / FileVault full-disk encryption</strong>, zero-touch <strong>Windows Autopilot</strong> setup for new laptops, silent OS/app patching, app-protection policies on personal phones, and instant <strong>remote wipe</strong> of company manuscripts &amp; mailboxes if a laptop or tablet is lost or stolen.<br/>• <strong>Microsoft Purview (Information Protection, DLP &amp; Compliance):</strong> Applies <strong>Sensitivity Labels</strong> (e.g. <em>Confidential — Unreleased Manuscript</em>) that travel with Word/Excel/PDF files and enforce encryption/access controls even outside your organisation; <strong>Data Loss Prevention (DLP)</strong> rules that catch and block accidental emails containing author bank details, tax numbers, or embargoed galleys; plus unified <strong>Audit Logs</strong>, eDiscovery, retention policies, and legal hold for UK/EU GDPR &amp; Cyber Essentials Plus.' },
            { title: 'Google Workspace Counterparts (Subject to Change)', badge: 'Browser-First Simplicity', body: '• <strong>Business Starter:</strong> Custom Gmail + Meet + Docs/Sheets/Slides + 30 GB pooled storage per user (roughly parallels M365 Business Basic).<br/>• <strong>Business Standard:</strong> 2 TB pooled storage per user, Shared Drives, appointment booking, Gemini/workspace features (parallels M365 Business Standard — minus installed desktop Word/Excel!).<br/>• <strong>Business Plus:</strong> 5 TB pooled storage, <strong>Google Vault</strong> eDiscovery/archiving, enhanced endpoint management &amp; audit logs (parallels M365 Business Premium).<br/>• <strong>Strengths:</strong> Ultra-clean single Admin Console, superb Gmail spam filtering, effortless Linux/macOS/Windows browser parity, and historically stronger uptime during 2026 M365 wobbles.' },
            { title: 'Microsoft Publisher Discontinuation (October 2026) &amp; FOSS Replacements', badge: 'End of Life · Oct 2026', badgeClass: 'warn', body: 'Microsoft announced the <strong>retirement and discontinuation of Microsoft Publisher in October 2026</strong> (removing it from Microsoft 365 and ending support), leaving small businesses, churches, community newsletters, and indie print makers searching for alternatives:<br/>• <strong>Active FOSS / Open-Source Replacements:</strong> <strong>Scribus</strong> (mature cross-platform CMYK/PDF desktop publishing — the closest free open-source DTP replacement), <strong>LibreOffice Draw &amp; Writer</strong> (with growing layout/DTP improvements and <code>.pub</code> import filters via <code>libmspub</code>!), <strong>Inkscape</strong> (free SVG/vector layout &amp; Trace Bitmap vectorisation), plus emerging community FOSS Publisher-replacement efforts.<br/>• <strong>Commercial / Indie Alternatives:</strong> <strong>Affinity Publisher</strong> (one-time/Canva ecosystem) for print brochures — and <strong>Ebookbuild Studio</strong> itself for craft EPUB 2/3, 5×8″ print proofs, and archival books!' },
          ])}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🌐 Domain DNS Setup (M365 &amp; Google Workspace) &amp; Email Authentication 101</h3>
            <span class="lib-val-pill clean">Registrar TXT · MX · SPF · DKIM · DMARC · BIMI</span>
          </div>
          <p class="help-p">Back in 2015, small presses commonly wired Microsoft Outlook straight to the basic POP/IMAP mailbox bundled with shared web hosting (still spot-checkable on old domains with <code>dig MX domain.com</code>!). Today, strict anti-spam enforcement by Gmail, Outlook.com, and Yahoo means shared-host mailboxes routinely land in spam unless you move to dedicated cloud mail (<strong>Microsoft 365</strong> or <strong>Google Workspace</strong>) and configure your domain’s DNS records cleanly at your registrar (e.g. Cloudflare, Porkbun, Namecheap, Mythic Beasts).</p>
          ${kvList([
            { title: 'Step 1 · Domain Verification via Registrar TXT Record', badge: 'Prove You Own the Domain', badgeClass: 'clean', body: 'When onboarding your domain into Microsoft 365 Admin Center or Google Workspace Admin Console, neither provider asks you to transfer domain registration away from your registrar — instead, they give you a unique <strong>DNS <code>TXT</code> record</strong> to paste at your domain root (<code>@</code>):<br/>• <strong>Microsoft 365:</strong> Add a <code>TXT</code> record at <code>@</code> such as <code>MS=ms12345678</code>.<br/>• <strong>Google Workspace:</strong> Add a <code>TXT</code> record at <code>@</code> such as <code>google-site-verification=abc123…</code>.<br/>Once DNS propagates (usually 2–15 minutes), click <em>Verify</em> — then you may safely keep or clean up the verification TXT once activated (or keep it permanently so re-checks never fail).' },
            { title: 'Step 2 · Cut Over MX &amp; Autodiscover Records', badge: 'Route Inbound Mail', body: 'Remove legacy shared-host <code>MX</code> records and point your domain’s <strong><code>MX</code></strong> record to your cloud mail exchanger:<br/>• <strong>Microsoft 365:</strong> Priority <code>0</code> → <code>yourdomain-com.mail.protection.outlook.com</code> + <code>CNAME</code> <code>autodiscover</code> → <code>autodiscover.outlook.com</code>.<br/>• <strong>Google Workspace:</strong> Priority <code>1</code> → <code>smtp.google.com</code> (modern single-MX format; older domains use the 5 <code>aspmx.l.google.com</code> records).' },
            { title: 'SPF (Sender Policy Framework · TXT at <code>@</code>) — The Authorised Guest List', badge: 'Who May Send?', badgeClass: 'clean', body: 'A single <code>TXT</code> record at your domain root listing every server authorised to send email on behalf of <code>@yourdomain.com</code>:<br/>• <strong>M365 example:</strong> <code>v=spf1 include:spf.protection.outlook.com -all</code><br/>• <strong>Google Workspace example:</strong> <code>v=spf1 include:_spf.google.com ~all</code><br/>• <strong>Watch-Out:</strong> Never publish <em>two</em> separate <code>v=spf1</code> TXT records (always merge into one!) and stay strictly under the RFC 7208 <strong>10-DNS-lookup limit</strong> or SPF evaluates as <code>permerror</code>!' },
            { title: 'DKIM (DomainKeys Identified Mail · TXT/CNAME at <code>selector._domainkey</code>) — The Tamper-Evident Wax Seal', badge: 'Proves Letter Stayed Sealed!', badgeClass: 'clean', body: 'Think of <strong>DKIM</strong> as a cryptographic <strong>wax seal ensuring the letter remained sealed and untampered from sender to recipient</strong>! Your mail server hashes key headers + message body and signs them with a private cryptographic key (2048-bit RSA); the recipient’s server fetches your public key from DNS (<code>selector1._domainkey.yourdomain.com</code> for M365 CNAMEs, or <code>google._domainkey</code> TXT for Workspace) to verify that not a single byte was altered in transit — and survives email forwarding where SPF breaks!' },
            { title: 'DMARC (TXT at <code>_dmarc.yourdomain.com</code>) — What Happens If SPF &amp; DKIM Fail?', badge: 'Enforcement Policy &amp; Reports', badgeClass: 'warn', body: '<strong>DMARC</strong> ties SPF and DKIM together via <strong>identifier alignment</strong> (checking that the visible <code>From:</code> header domain matches the authenticated SPF/DKIM domain) and instructs receiving mail servers <strong>what to do when checks fail</strong>:<br/>• <strong><code>p=none</code> (Monitor First):</strong> Deliver normally while emailing daily XML aggregate reports to your <code>rua=</code> address — always start here for 2–4 weeks so you don’t break your own newsletter or invoice tool!<br/>• <strong><code>p=quarantine</code> (Step 2):</strong> Route unauthenticated / spoofed emails straight into the recipient’s Spam/Junk folder.<br/>• <strong><code>p=reject</code> (Gold Standard):</strong> Instruct Gmail/Outlook/Yahoo to <strong>outright reject</strong> forged emails impersonating your publishing house!' },
            { title: 'BIMI (Brand Indicators for Message Identification · TXT at <code>default._bimi</code>)', badge: 'Verified Inbox Logo · Pricey!', badgeClass: 'muted', body: 'Once your domain enforces <code>DMARC p=quarantine</code> or <code>p=reject</code>, <strong>BIMI</strong> lets supporting inboxes (Gmail, Apple Mail, Yahoo) display your publishing house’s crisp <strong>SVG Tiny PS</strong> colophon logo right next to every email!<br/>• <strong>Honest Micropublisher Reality:</strong> While the DNS record itself is free, Gmail and Apple Mail require a paid <strong>VMC (Verified Mark Certificate)</strong> backed by a <strong>registered trademark</strong> — typically costing <strong>~$1,000–$1,500 USD/year</strong> (DigiCert / Entrust; newer Common Mark Certificates [CMC] lower the trademark barrier slightly but still cost hundreds/year). Included here for architectural completeness — nail <strong>SPF + DKIM + DMARC <code>p=reject</code></strong> first for £0!' },
          ])}
          ${codeBlock('Useful Cross-Platform Networking & DNS Commands (whois · host · nslookup · dig)', 'bash', `# 1. WHOIS — Check domain registrar, expiry date & authoritative nameservers
#    (Built-in on macOS & GNU/Linux; on Windows install Sysinternals whois.exe or use WSL)
whois yourdomain.com

# 2. NSLOOKUP — Pre-installed on Windows (CMD/PowerShell), macOS & GNU/Linux!
nslookup -type=mx yourdomain.com
nslookup -type=txt yourdomain.com
nslookup -type=txt _dmarc.yourdomain.com 1.1.1.1

# 3. HOST — Clean, concise DNS lookups on macOS & GNU/Linux (bind9-host)
host -t mx yourdomain.com
host -t txt yourdomain.com
host -t txt _dmarc.yourdomain.com

# 4. DIG — The DNS gold standard on macOS & GNU/Linux (and WSL / BIND tools on Windows)
dig +short MX yourdomain.com
dig +short TXT yourdomain.com
dig +short CNAME selector1._domainkey.yourdomain.com     # Microsoft 365 DKIM
dig +short TXT google._domainkey.yourdomain.com          # Google Workspace DKIM
dig +short TXT _dmarc.yourdomain.com
dig +short TXT default._bimi.yourdomain.com
dig @8.8.8.8 yourdomain.com ANY +noall +answer           # Query Google DNS directly

# Example hardened DMARC record (start with p=none -> p=quarantine -> p=reject):
_dmarc.yourdomain.com.  TXT  "v=DMARC1; p=reject; sp=reject; adkim=r; aspf=r; rua=mailto:dmarc@yourdomain.com; pct=100"`)}
        </div>

        <div class="mini-card help-card">
          <div class="mini-card-head">
            <h3 style="margin:0">🎨 Notable Popular Colour Schemes &amp; Dracula Pro Support in Studio</h3>
            <span class="lib-val-pill clean">16 Built-In Themes + Licensed Pro Unlock</span>
          </div>
          <p class="help-p">Long 8-hour proofing and XHTML editing sessions demand comfortable, legible colour schemes. Ebookbuild Studio ships with <strong>16 curated open-source themes</strong> (Style menu → Theme) plus a clean local unlock slot for legitimate <strong>Dracula Pro</strong> owners:</p>
          ${kvList([
            { title: 'Dracula Classic (Free), Dracula Soft (Free), Alucard Classic (Free) &amp; Custom Themes Studio', badge: 'All Free MIT Variants + Local JSON', badgeClass: 'clean', body: '<strong>Dracula</strong> (created by Zeno Rocha in 2013) is one of the most iconic dark palettes in software engineering; its colour-spec evolution over the past decade is tracked publicly in the Git commit history of <code>dracula/dracula-theme</code> and <code>dracula/visual-studio-code</code>. Studio includes <strong>all three publicly available MIT variants</strong> out of the box: <strong>Dracula Classic (Free)</strong>, <strong>Dracula Soft (Free)</strong> (the official lower-contrast VS Code variant), and <strong>Alucard Classic (Free)</strong> (the official light companion). To load your own private palettes or commercial themes you have purchased (such as <strong>Dracula Pro</strong> variants from <code>draculatheme.com/pro</code>) outside the public repo, open <strong>Style → 🎨 Custom Themes Studio</strong> and paste any 11-colour JSON palette into your local <code>studio.db</code>!' },
            { title: 'Other Beloved Open-Source Colour Schemes Built Into Studio', badge: 'Zero Bloat · Instant Switch', body: '• <strong>Catppuccin Mocha &amp; Latte:</strong> Soothing warm pastel dark &amp; light palettes beloved across modern editors.<br/>• <strong>Nord:</strong> Calm Arctic blue-grey contrast engineered to reduce eye strain.<br/>• <strong>Gruvbox Dark:</strong> Retro warm amber, cream, and olive tones — a perennial classic for long prose &amp; code sessions.<br/>• <strong>Tokyo Night &amp; One Dark Pro:</strong> Crisp indigo/slate dark schemes popular across VS Code &amp; Neovim.<br/>• <strong>Monokai Classic:</strong> Iconic vibrant high-contrast syntax highlighting.<br/>• <strong>Rosé Pine, Everforest Dark &amp; Kanagawa Wave:</strong> Low-glare botanical, twilight, and Hokusai sumi-ink palettes.' },
            { title: 'Classic Editor Theme Lineage (Atom / Pulsar · VS Code · Notepad++ · Sublime Text)', badge: 'Editor History', body: '• <strong>Atom (2014–2022) &amp; Community Successor Pulsar (<code>pulsar-edit.dev</code>):</strong> Shipped with <strong>One Dark</strong> (which inspired VS Code’s mega-hit <em>One Dark Pro</em>!), <strong>One Light</strong>, <strong>Atom Dark</strong>, <strong>Atom Light</strong>, <strong>Solarized Dark / Light</strong>, and <strong>Base16 Tomorrow Dark / Light</strong>.<br/>• <strong>VS Code (Built-In):</strong> <strong>Dark Modern / Light Modern</strong>, <strong>Dark+ / Light+</strong> (Studio’s Motley Dark/Light syntax heritage!), <strong>Monokai</strong>, <strong>Monokai Dimmed</strong>, <strong>Solarized Dark / Light</strong>, <strong>Quiet Light</strong>, <strong>Abyss</strong>, <strong>Kimbie Dark</strong>, <strong>Red</strong>, <strong>Tomorrow Night Blue</strong>, and <strong>High Contrast Dark / Light</strong>.<br/>• <strong>Notepad++ (Built-In):</strong> <strong>Default (stylers.xml)</strong>, <strong>DarkModeDefault</strong>, <strong>Obsidian</strong>, <strong>Zenburn</strong>, <strong>Twilight</strong>, <strong>Monokai</strong>, <strong>Solarized / Solarized-light</strong>, <strong>Deep Black</strong>, <strong>Bespin</strong>, <strong>Choco</strong>, <strong>Ruby Blue</strong>, <strong>Vibrant Ink</strong>, <strong>Plastic Code Wrap</strong>, <strong>MossyLawn</strong>, <strong>Navajo</strong>, <strong>HotFudgeSundae</strong>, <strong>Hello Kitty</strong>, and <strong>Tomorrow Night</strong> variants.<br/>• <strong>Sublime Text:</strong> Popularised <strong>Monokai</strong> (Wimer Hazenberg), <strong>Mariana</strong>, <strong>Breakers</strong>, <strong>Sixteen</strong>, and <strong>Celeste</strong>.' },
          ])}
        </div>
      `;

    default:
      return '';
  }
}
