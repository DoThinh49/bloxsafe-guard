/**
 * BloxSafe Guard — Bilingual i18n Module (Vietnamese + English, Auto-Detect)
 * Works identically in:
 *  - Chrome MV3 Service Worker (importScripts)
 *  - Chrome MV3 Content Scripts (globalThis.BloxSafeI18n)
 *  - Extension UI Pages (window.BloxSafeI18n)
 *  - Node.js unit tests (module.exports)
 */
(function (root) {
  'use strict';

  function detectBrowserLocale() {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function') {
        const uiLang = chrome.i18n.getUILanguage();
        if (uiLang) return uiLang;
      }
    } catch (_) {}
    try {
      if (typeof navigator !== 'undefined' && navigator.language) {
        return navigator.language;
      }
    } catch (_) {}
    try {
      const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale;
      if (intlLocale) return intlLocale;
    } catch (_) {}
    return 'en';
  }

  /**
   * Resolves active language ('vi' or 'en') from user preference ('auto' | 'vi' | 'en')
   * and browser locale. Vietnamese locales ('vi', 'vi-VN', 'vi_VN') map to 'vi';
   * all non-Vietnamese locales map to 'en'.
   */
  function resolveLanguage(preference = 'auto', browserLocale) {
    const pref = String(preference || 'auto').toLowerCase().trim();
    if (pref === 'vi' || pref === 'en') return pref;

    const rawLocale = browserLocale !== undefined ? String(browserLocale || '') : detectBrowserLocale();
    const norm = rawLocale.toLowerCase().replace('_', '-').trim();
    if (norm === 'vi' || norm.startsWith('vi-')) {
      return 'vi';
    }
    return 'en';
  }

  const MESSAGES = Object.freeze({
    vi: Object.freeze({
      // Shell & Telemetry
      rail_l1: 'Gắn nhãn',
      rail_l1_title: 'Gắn nhãn link và bắt che link Markdown trên web',
      rail_l2: 'Chặn tab',
      rail_l2_title: 'Chặn mở tab giả và giải mã link rút gọn',
      rail_l3: 'Chặn web nhái',
      rail_l3_title: 'Chặn trang đăng nhập Roblox giả mạo',
      status_all_on: 'Đang bật đủ 3 lớp bảo vệ',
      status_partial: 'Đang bật {active}/3 lớp bảo vệ',
      status_paused: 'Đang tạm tắt bảo vệ',
      master_toggle_aria: 'Bật hoặc tắt lá chắn BloxSafe Guard',
      stat_blocked: 'Đã chặn',
      stat_verified: 'Roblox thật',
      stat_community: 'Blacklist CĐ',

      // Tabs
      tab_inspector: 'Soi Link',
      tab_history: 'Lịch sử',
      tab_settings: 'Cài đặt',

      // Tab 1: Inspector & Username
      inspect_label: 'Kiểm tra link Server VIP, Profile hoặc link rút gọn',
      inspect_placeholder: 'Dán link VIP hoặc Markdown...',
      inspect_btn: 'Soi ngay',
      inspect_btn_loading: 'Đang soi...',
      inspect_helper: 'Hỗ trợ dán cả câu chat hoặc link Markdown trên Discord; giải mã link rút gọn không gửi cookie.',
      inspect_err_empty: 'Hãy dán đường link cần kiểm tra vào ô phía trên.',
      inspect_err_fail: 'Không thể phân tích đường dẫn này. Hãy thử dán lại link đầy đủ.',
      diff_bad_label: 'Tên miền đích thật',
      diff_good_label: 'Chính chủ duy nhất',
      meta_type: 'Loại',
      meta_game: 'Trò chơi',
      meta_code: 'Mã Server',
      chain_title: 'Chuỗi chuyển hướng đã giải mã:',
      neutral_reason: 'Link không thuộc Roblox và không có dấu hiệu giả mạo Roblox.',
      btn_open_app: 'Mở thẳng App (Né web VNG)',
      btn_open_web: 'Mở trên Web',
      btn_copy_report: 'Copy báo cáo gửi Mod',
      btn_block_domain: 'Chặn tên miền',
      username_label: 'Vào phòng bằng Username Roblox (không cần link)',
      username_placeholder: 'Nhập Username Roblox...',
      username_btn: 'Tìm trên Roblox',
      username_err: 'Username Roblox gồm 3–20 ký tự chữ, số hoặc dấu gạch dưới (_).',

      // Verdict badges
      badge_safe: 'An toàn',
      badge_warning: 'Cảnh báo',
      badge_danger: 'Lừa đảo',
      badge_neutral: 'Trung lập',

      // Tab 2: History
      history_heading: 'Nhật ký link đã chặn',
      history_clear: 'Xóa lịch sử',
      history_clear_confirm: 'Bấm lại để xác nhận xóa',
      history_empty: 'Chưa ghi nhận link lừa đảo nào bị chặn.',
      history_empty_cta: 'Kiểm tra một link',

      // Tab 3: Settings & Lists
      lang_heading: 'Ngôn ngữ hiển thị',
      lang_label: 'Tự động theo trình duyệt hoặc chọn thủ công',
      lang_auto: 'Tự động (Auto)',
      lang_vi: 'Tiếng Việt',
      lang_en: 'English',
      community_heading: 'Danh sách đen cộng đồng (GitHub)',
      community_sync_btn: 'Cập nhật',
      community_sync_loading: 'Đang tải...',
      community_not_synced: 'Chưa tải danh sách (bấm Cập nhật)',
      community_syncing: 'Đang tải danh sách từ GitHub...',
      community_synced_summary: '{count} tên miền, cập nhật {time}',
      community_feed_count: '{count} tên miền',
      community_feed_error: 'Lỗi ({error})',
      custom_feed_placeholder: 'Thêm URL nguồn JSON/TXT công khai...',
      custom_feed_btn: 'Thêm nguồn',
      personal_lists_heading: 'Danh sách tên miền cá nhân',
      blacklist_label: 'Chặn vĩnh viễn',
      blacklist_placeholder: 'vd: fake-vip.xyz',
      blacklist_btn: 'Chặn tên miền',
      whitelist_label: 'Ngoại lệ tin cậy',
      whitelist_placeholder: 'vd: trang-tin-cay.com',
      whitelist_btn: 'Thêm tin cậy',
      protection_heading: 'Cấu hình bảo vệ',
      toggle_l1: 'Gắn nhãn link và bắt che link Markdown trên web',
      toggle_l2: 'Chặn mở tab giả và tự giải mã link rút gọn',
      toggle_l3: 'Chặn trang đăng nhập Roblox giả mạo',
      toggle_direct_app: 'Mở thẳng App Roblox cho link Server VIP thật (Né web VNG)',
      toggle_community: 'Tự động cập nhật danh sách đen cộng đồng (12 tiếng/lần)',

      // Toasts & Feedback
      toast_copied_report: 'Đã copy báo cáo gửi Mod.',
      toast_domain_blocked: 'Đã chặn tên miền {domain}.',
      toast_history_cleared: 'Đã xóa lịch sử.',
      toast_sync_ok: 'Đã cập nhật {count} tên miền lừa đảo.',
      toast_sync_fail: 'Không thể cập nhật lúc này; đang chạy bộ luật offline và cache.',
      toast_feed_loading: 'Đang thêm và tải nguồn danh sách...',
      toast_feed_added: 'Đã thêm nguồn danh sách cộng đồng.',
      toast_feed_removed: 'Đang cập nhật lại nguồn danh sách...',
      toast_bl_added: 'Đã chặn tên miền vào danh sách cá nhân.',
      toast_wl_added: 'Đã thêm tên miền vào danh sách tin cậy.',
      toast_invalid_domain: 'Tên miền không hợp lệ.',
      toast_invalid_feed: 'URL nguồn không hợp lệ.',
      toast_clipboard_err: 'Không thể truy cập clipboard tự động.',

      // Time ago
      time_never: 'chưa cập nhật',
      time_just_now: 'vừa xong',
      time_mins_ago: '{n} phút trước',
      time_hours_ago: '{n} giờ trước',

      // Context menu & Background layers
      ctx_inspect_link: 'Soi link Server VIP bằng BloxSafe Guard',
      layer_1_click: 'Lớp 1 (Chặn click trên web)',
      layer_1_unshorten: 'Lớp 1 (Giải mã link rút gọn)',
      layer_2_tab: 'Lớp 2 (Chặn mở tab)',
      layer_2_unshorten: 'Lớp 2 (Giải mã link rút gọn)',
      layer_3_dom: 'Lớp 3 (Chặn web nhái)',
      layer_ctx: 'Soi bằng chuột phải',
      shortener_blocked_prefix: 'Lừa đảo ẩn sau link rút gọn: {title}',
      dom_clone_history_title: 'Trang web nhái giao diện đăng nhập Roblox',

      // Inline Content Badges & Modals
      inline_bf_vip: 'Blox Fruits VIP',
      inline_rbx_vip: 'Roblox VIP thật',
      inline_rbx_ok: 'Roblox chính chủ',
      inline_md_spoof: 'Che link giả',
      inline_ip_logger: 'IP Logger',
      inline_blacklist: 'Blacklist scam',
      inline_cookie_stealer: 'Mã độc cookie',
      inline_homograph: 'Ký tự giả mạo',
      inline_scam: 'Lừa đảo Roblox',
      inline_shortener: 'Link rút gọn',
      inline_not_roblox: 'Không phải roblox.com',
      inline_open_app: 'Vào App',
      inline_open_app_title: 'Mở thẳng vào App Roblox (Né lỗi web VNG — Không cần VPN)',
      modal_subtitle: 'Phân tích bảo mật từ BloxSafe Guard',
      modal_resolving: 'Đang giải mã link rút gọn an toàn ở nền...',
      modal_resolved: 'Đã giải mã xong đường dẫn đích.',
      modal_resolve_fail: 'Không thể giải mã — hãy hỏi thẳng Username Roblox chủ phòng.',
      modal_btn_close_safe: 'Đóng (An toàn)',
      modal_btn_unshorten: 'Soi đích thật (An toàn)',
      modal_btn_proceed: 'Tôi tin tưởng link này, vẫn mở',
      modal_btn_trust_open: 'Tôi tin tưởng link này, vẫn mở',
      modal_btn_trust_open_confirm: 'Xác nhận lần 2: Vẫn mở link',
      modal_trust_warn: 'Cảnh báo: Chỉ bấm lần nữa nếu bạn chắc chắn 100% link này an toàn. Tuyệt đối không đăng nhập Roblox trên trang lạ.',
      modal_chain_header: 'Chuỗi chuyển hướng đã giải mã (không gửi cookie):',
      clone_title: 'Trang nhái giao diện đăng nhập Roblox',
      clone_subtitle: 'Phát hiện biểu mẫu đăng nhập giả trên tên miền lạ',
      clone_warning: 'Tuyệt đối không nhập tài khoản hoặc mật khẩu Roblox tại đây. Toàn bộ ô mật khẩu trên trang này đã bị khóa.',
      clone_current_host: 'Trang web hiện tại (lạ)',
      clone_official_host: 'Trang đăng nhập chính chủ',
      clone_btn_leave: 'Quay lại trang an toàn',
      clone_btn_ignore: 'Tôi tin tưởng trang này, vẫn vào',
      clone_btn_ignore_confirm: 'Xác nhận lần 2: Mở khóa & ẩn cảnh báo',
      clone_ignore_warn: 'Cảnh báo: Chỉ bấm lần nữa nếu bạn chắc chắn 100% trang này an toàn và không giả mạo Roblox.',

      // Blocked Full Page
      blocked_page_title: 'BloxSafe Guard — Đã chặn liên kết nguy hiểm',
      blocked_pill_danger: 'Đã chặn khẩn cấp',
      blocked_subtitle: 'Liên kết đã bị cắt ngang trước khi tải để bảo vệ mật khẩu và cookie phiên đăng nhập Roblox của bạn.',
      blocked_compare_bad: 'Tên miền link này trỏ tới (nguy hiểm)',
      blocked_compare_good: 'Tên miền chính chủ duy nhất của Roblox',
      blocked_url_label: 'Đường dẫn đã chặn (vô hiệu hóa an toàn)',
      blocked_chain_label: 'Chuỗi chuyển hướng đã phát hiện',
      blocked_reasons_label: 'Dấu hiệu lừa đảo đã phát hiện',
      blocked_tip_strong: 'Cách săn Leviathan an toàn:',
      blocked_tip_body: 'Hỏi thẳng Username Roblox của chủ phòng rồi tự mở app Roblox trên máy để tìm tên và tham gia thay vì bấm link lạ.',
      blocked_btn_back: 'Quay lại an toàn',
      blocked_btn_blacklist: 'Chặn vĩnh viễn',
      blocked_btn_bypass: 'Tôi tin tưởng trang này, vẫn vào',
      blocked_btn_bypass_confirm: 'Xác nhận lần 2: Vẫn mở (1 lần)',
      blocked_bypass_warn: 'Cảnh báo: Chỉ bấm lần nữa nếu bạn chắc chắn 100% trang này an toàn. Không nhập mật khẩu Roblox ở trang lạ.',
      ext_notice_footer: 'Bạn thấy thông báo này vì đang bật tiện ích BloxSafe Guard. Nếu thấy phiền, hãy mở biểu tượng BloxSafe Guard trên thanh trình duyệt để gạt tắt.',

      // Launcher Page
      launch_page_title: 'BloxSafe Guard — Mở thẳng App Roblox',
      launch_verified_pill: 'Đã xác thực roblox.com chính chủ',
      launch_title: 'Đang gọi thẳng App Roblox vào Server VIP',
      launch_subtitle: 'Bỏ qua trang web roblox.com hay bị lỗi trên mạng VN (VNG) mà không cần bật VPN.',
      launch_lbl_category: 'Phân loại',
      launch_lbl_game: 'Trò chơi',
      launch_lbl_uri: 'Lệnh gọi ứng dụng',
      launch_tip_strong: 'Mẹo mở 1 chạm lần sau:',
      launch_tip_body: 'Khi trình duyệt hiện hộp thoại "Open Roblox?", hãy tick ô Always allow (Luôn cho phép) rồi chọn Open Roblox.',
      launch_btn_app: 'Mở thẳng App Roblox ngay',
      launch_btn_web: 'Mở bằng Web (nếu bật VPN)',
      launch_btn_copy: 'Copy roblox://',
      launch_status_sent: 'Đã gửi lệnh mở App Roblox. Nếu hộp thoại trình duyệt hiện ra, hãy bấm "Open Roblox".',
      launch_status_copied: 'Đã copy lệnh gọi ứng dụng roblox://.',
      launch_status_invalid: 'Liên kết mở ứng dụng không hợp lệ.',

      // Mod Report Template
      report_header: '[BloxSafe Guard] Báo cáo link Server VIP Roblox lừa đảo:',
      report_link: 'Link (đã khóa an toàn)',
      report_domain: 'Tên miền thật',
      report_reasons: 'Phát hiện',
      report_chain: 'Chuỗi chuyển hướng',
      report_footer: 'Cảnh báo: Tuyệt đối KHÔNG bấm và KHÔNG đăng nhập acc Roblox!'
    }),

    en: Object.freeze({
      // Shell & Telemetry
      rail_l1: 'Link tags',
      rail_l1_title: 'Inline link badges and Discord Markdown spoof protection',
      rail_l2: 'Tab guard',
      rail_l2_title: 'Blocks phishing tabs before load and unshortens redirect chains',
      rail_l3: 'Fake login',
      rail_l3_title: 'Blocks cloned Roblox login forms on unknown domains',
      status_all_on: 'All 3 protection layers active',
      status_partial: '{active} of 3 protection layers active',
      status_paused: 'Protection paused',
      master_toggle_aria: 'Enable or disable BloxSafe Guard protection',
      stat_blocked: 'Blocked',
      stat_verified: 'Verified',
      stat_community: 'Community DB',

      // Tabs
      tab_inspector: 'Inspect',
      tab_history: 'History',
      tab_settings: 'Settings',

      // Tab 1: Inspector & Username
      inspect_label: 'Inspect VIP Server, Profile, or shortened link',
      inspect_placeholder: 'Paste VIP or Markdown link...',
      inspect_btn: 'Inspect',
      inspect_btn_loading: 'Checking...',
      inspect_helper: 'Supports full chat messages and Discord Markdown links; unshortens safely without sending cookies.',
      inspect_err_empty: 'Paste a link into the field above to inspect it.',
      inspect_err_fail: 'Could not analyze this input. Paste the full link and try again.',
      diff_bad_label: 'Actual destination',
      diff_good_label: 'Only official domain',
      meta_type: 'Type',
      meta_game: 'Experience',
      meta_code: 'Server Code',
      chain_title: 'Resolved redirect chain:',
      neutral_reason: 'Not a Roblox domain and no Roblox phishing indicators found.',
      btn_open_app: 'Launch Roblox App directly',
      btn_open_web: 'Open in Browser',
      btn_copy_report: 'Copy Mod report',
      btn_block_domain: 'Block domain',
      username_label: 'Join safely by Roblox Username (no link needed)',
      username_placeholder: 'Roblox username...',
      username_btn: 'Find on Roblox',
      username_err: 'Roblox usernames are 3–20 letters, numbers, or underscores (_).',

      // Verdict badges
      badge_safe: 'Safe',
      badge_warning: 'Warning',
      badge_danger: 'Scam',
      badge_neutral: 'Neutral',

      // Tab 2: History
      history_heading: 'Blocked threat log',
      history_clear: 'Clear history',
      history_clear_confirm: 'Click again to confirm clear',
      history_empty: 'No scam links blocked yet.',
      history_empty_cta: 'Inspect a link',

      // Tab 3: Settings & Lists
      lang_heading: 'Display language',
      lang_label: 'Auto-match browser language or choose manually',
      lang_auto: 'Auto-detect',
      lang_vi: 'Tiếng Việt',
      lang_en: 'English',
      community_heading: 'Community Blacklist (GitHub)',
      community_sync_btn: 'Update',
      community_sync_loading: 'Syncing...',
      community_not_synced: 'Not synced yet (click Update)',
      community_syncing: 'Downloading feeds from GitHub...',
      community_synced_summary: '{count} domains, updated {time}',
      community_feed_count: '{count} domains',
      community_feed_error: 'Error ({error})',
      custom_feed_placeholder: 'Add public JSON/TXT blocklist URL...',
      custom_feed_btn: 'Add feed',
      personal_lists_heading: 'Personal domain lists',
      blacklist_label: 'Always block (Blacklist)',
      blacklist_placeholder: 'e.g. fake-vip.xyz',
      blacklist_btn: 'Block domain',
      whitelist_label: 'Trusted exceptions (Whitelist)',
      whitelist_placeholder: 'e.g. trusted-site.com',
      whitelist_btn: 'Trust domain',
      protection_heading: 'Protection settings',
      toggle_l1: 'Inline link badges & Markdown spoof detection',
      toggle_l2: 'Block phishing tabs & unshorten redirects',
      toggle_l3: 'Block cloned Roblox login pages on unknown domains',
      toggle_direct_app: 'Auto-launch Roblox App for verified VIP Server links',
      toggle_community: 'Auto-sync community scam feeds (every 12h)',

      // Toasts & Feedback
      toast_copied_report: 'Copied Mod report (defanged link).',
      toast_domain_blocked: 'Blocked domain {domain}.',
      toast_history_cleared: 'History cleared.',
      toast_sync_ok: 'Updated {count} scam domains.',
      toast_sync_fail: 'Sync unavailable right now; offline rules and cache remain active.',
      toast_feed_loading: 'Adding and syncing custom feed...',
      toast_feed_added: 'Custom blocklist feed added.',
      toast_feed_removed: 'Updating blocklist feeds...',
      toast_bl_added: 'Domain added to personal blacklist.',
      toast_wl_added: 'Domain added to trusted whitelist.',
      toast_invalid_domain: 'Invalid domain name.',
      toast_invalid_feed: 'Invalid feed URL.',
      toast_clipboard_err: 'Could not access clipboard automatically.',

      // Time ago
      time_never: 'never',
      time_just_now: 'just now',
      time_mins_ago: '{n}m ago',
      time_hours_ago: '{n}h ago',

      // Context menu & Background layers
      ctx_inspect_link: 'Inspect VIP link with BloxSafe Guard',
      layer_1_click: 'Layer 1 (In-page block)',
      layer_1_unshorten: 'Layer 1 (Unshortened link)',
      layer_2_tab: 'Layer 2 (Tab blocked)',
      layer_2_unshorten: 'Layer 2 (Unshortened link)',
      layer_3_dom: 'Layer 3 (Fake login shield)',
      layer_ctx: 'Right-click inspect',
      shortener_blocked_prefix: 'Scam hidden behind shortener: {title}',
      dom_clone_history_title: 'Cloned Roblox login page detected',

      // Inline Content Badges & Modals
      inline_bf_vip: 'Blox Fruits VIP',
      inline_rbx_vip: 'Verified Roblox VIP',
      inline_rbx_ok: 'Official Roblox',
      inline_md_spoof: 'Hidden fake link',
      inline_ip_logger: 'IP Logger',
      inline_blacklist: 'Scam blacklist',
      inline_cookie_stealer: 'Cookie stealer',
      inline_homograph: 'Lookalike chars',
      inline_scam: 'Fake Roblox link',
      inline_shortener: 'Shortened link',
      inline_not_roblox: 'Not roblox.com',
      inline_open_app: 'Open App',
      inline_open_app_title: 'Launch directly into the native Roblox App (skips web redirect)',
      modal_subtitle: 'Security check by BloxSafe Guard',
      modal_resolving: 'Safely resolving shortened link in background...',
      modal_resolved: 'Finished resolving final destination.',
      modal_resolve_fail: 'Could not resolve link — ask the host for their Roblox username instead.',
      modal_btn_close_safe: 'Close (Safe)',
      modal_btn_unshorten: 'Inspect destination (Safe)',
      modal_btn_proceed: 'I trust this link, open anyway',
      modal_btn_trust_open: 'I trust this link, open anyway',
      modal_btn_trust_open_confirm: 'Confirm again: Open link',
      modal_trust_warn: 'Warning: Click again only if you are 100% certain this link is safe. Never log into Roblox on unfamiliar sites.',
      modal_chain_header: 'Resolved redirect chain (cookies omitted):',
      clone_title: 'Cloned Roblox login page detected',
      clone_subtitle: 'Fake credential form spotted on an unfamiliar domain',
      clone_warning: 'Never enter your Roblox username or password here. All password fields on this page have been locked.',
      clone_current_host: 'Current website (untrusted)',
      clone_official_host: 'Official login domain',
      clone_btn_leave: 'Go back to safety',
      clone_btn_ignore: 'I trust this site, proceed anyway',
      clone_btn_ignore_confirm: 'Confirm again: Unlock & dismiss',
      clone_ignore_warn: 'Warning: Click again only if you are 100% certain this site is safe and not impersonating Roblox.',

      // Blocked Full Page
      blocked_page_title: 'BloxSafe Guard — Dangerous Link Blocked',
      blocked_pill_danger: 'Blocked threat',
      blocked_subtitle: 'Navigation was stopped before loading to protect your Roblox password and session cookie.',
      blocked_compare_bad: 'Actual destination (dangerous)',
      blocked_compare_good: 'Only official Roblox domain',
      blocked_url_label: 'Blocked URL (safely defanged)',
      blocked_chain_label: 'Detected redirect chain',
      blocked_reasons_label: 'Detected phishing indicators',
      blocked_tip_strong: 'Safe Leviathan hunt tip:',
      blocked_tip_body: 'Ask the host for their Roblox username and join directly inside the Roblox app instead of clicking unknown links.',
      blocked_btn_back: 'Go back safely',
      blocked_btn_blacklist: 'Block permanently',
      blocked_btn_bypass: 'I trust this site, proceed anyway',
      blocked_btn_bypass_confirm: 'Confirm again: Open once',
      blocked_bypass_warn: 'Warning: Click again only if you are 100% certain this site is safe. Never log into Roblox on unfamiliar sites.',
      ext_notice_footer: "You're seeing this because BloxSafe Guard is enabled. If it gets in the way, click the BloxSafe Guard icon in your browser toolbar to turn it off.",

      // Launcher Page
      launch_page_title: 'BloxSafe Guard — Launch Roblox App',
      launch_verified_pill: 'Verified official roblox.com link',
      launch_title: 'Launching native Roblox App into VIP Server',
      launch_subtitle: 'Skips the roblox.com web redirect and hands the verified server code straight to the Roblox app.',
      launch_lbl_category: 'Link type',
      launch_lbl_game: 'Experience',
      launch_lbl_uri: 'App launch URI',
      launch_tip_strong: 'One-click tip for next time:',
      launch_tip_body: 'When your browser asks "Open Roblox?", check "Always allow" and click Open Roblox.',
      launch_btn_app: 'Launch Roblox App now',
      launch_btn_web: 'Open in Browser',
      launch_btn_copy: 'Copy roblox:// URI',
      launch_status_sent: 'Launch command sent to Roblox App. Click "Open Roblox" if your browser prompts.',
      launch_status_copied: 'Copied roblox:// launch URI.',
      launch_status_invalid: 'Invalid app launch URI.',

      // Mod Report Template
      report_header: '[BloxSafe Guard] Fake Roblox VIP Server scam report:',
      report_link: 'Link (defanged)',
      report_domain: 'Actual domain',
      report_reasons: 'Findings',
      report_chain: 'Redirect chain',
      report_footer: 'Warning: Do NOT click this link and NEVER enter your Roblox credentials!'
    })
  });

  function t(lang, key, params = {}) {
    const resolved = lang === 'vi' ? 'vi' : 'en';
    const dict = MESSAGES[resolved] || MESSAGES.en;
    let text = dict[key] !== undefined ? dict[key] : (MESSAGES.en[key] || key);
    for (const [k, v] of Object.entries(params || {})) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
    return text;
  }

  function formatTimeAgo(lang, ts) {
    if (!ts) return t(lang, 'time_never');
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return t(lang, 'time_just_now');
    if (diffSec < 3600) return t(lang, 'time_mins_ago', { n: Math.floor(diffSec / 60) });
    if (diffSec < 86400) return t(lang, 'time_hours_ago', { n: Math.floor(diffSec / 3600) });
    return new Date(ts).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US');
  }

  const api = {
    MESSAGES,
    detectBrowserLocale,
    resolveLanguage,
    t,
    formatTimeAgo
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.BloxSafeI18n = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
