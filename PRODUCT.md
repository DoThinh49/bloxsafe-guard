# BloxSafe Guard — Product Truth

## Product Summary
- **Name:** BloxSafe Guard (`v1.3.0`)
- **Platform:** Manifest V3 Browser Extension (Chrome, Edge, Cốc Cốc, Brave; Android via Mises/Kiwi Browser)
- **Language:** Vietnamese (`vi`)
- **Audience:** Vietnamese Roblox & Blox Fruits players joining Leviathan hunts and Private Servers shared via Discord (Web & Desktop App), YouTube, Facebook, and Zalo.

## Core Jobs to Be Done
1. **Verify or block Roblox VIP Server links instantly (3 layers):**
   - **L1 (In-Page Shield):** Inline verified/warning/danger tags directly on links inside Discord Web (channels + DMs), Facebook, YouTube; detects Discord Markdown spoofing, fake domains, Punycode/IDN homographs, IP loggers, shorteners, and Community Blacklist hits.
   - **L2 (Navigation Interceptor):** Intercepts phishing tabs before load (even when clicked from Discord Desktop App / Zalo) and safely traces URL shortener redirects without sending cookies or calling IP loggers.
   - **L3 (DOM Clone Shield):** Detects cloned Roblox login forms on unknown domains, locks password inputs immediately, and mounts an isolated Shadow-DOM warning overlay.
2. **Launch verified VIP Servers directly in the native Roblox App (`roblox://`):**
   - Converts verified official `roblox.com` Private Server links into `roblox://navigation/share_links?...` or `roblox://experiences/start?...` to bypass the broken `roblox.com` web routing on Vietnam ISPs without toggling VPNs.
3. **Inspect links, copy defanged Mod reports, and manage lists:**
   - Manual link inspector with redirect tracing, Safe Join / Direct App Launch, Username search without links, blocked threat history with defanged (`hxxps://`) Discord Mod reports, and automatic 12-hour GitHub Community Blacklist sync.

## Explicit Constraints
- Pure HTML/CSS/JavaScript (zero bundler required for "Load unpacked").
- Do NOT scan plain chat text for DM/F12 lure messages on Discord.
- Keep Popup security-focused and compact (`400px` wide) — no unrelated mini-games or bloat.
- Self-hosted fonts & inline SVGs only — zero external runtime UI requests.
