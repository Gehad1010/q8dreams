<?php
$DATA_DIR = __DIR__ . '/data';
$SETTINGS_FILE = $DATA_DIR . '/settings.json';
$LANDINGS_FILE = $DATA_DIR . '/landings.json';

// Ensure data files exist if visited before api.php
if (!file_exists($SETTINGS_FILE) || !file_exists($LANDINGS_FILE)) {
    define('Q8_INIT_ONLY', true);
    @include_once __DIR__ . '/api.php';
}

$settings = json_decode(@file_get_contents($SETTINGS_FILE), true) ?: [];
$landings = json_decode(@file_get_contents($LANDINGS_FILE), true) ?: [];

$type = $_GET['type'] ?? 'landing';

if ($type === 'legal') {
    $key = $_GET['key'] ?? 'privacy';
    $page = $settings['legal'][$key] ?? null;
    if (!$page || !file_exists(__DIR__ . '/legal.html')) {
        http_response_code(404);
        exit('Legal page not found');
    }
    $html = file_get_contents(__DIR__ . '/legal.html');
    $safeTitle = htmlspecialchars($page['title'] ?? '', ENT_QUOTES, 'UTF-8');
    $safeBody = htmlspecialchars($page['body'] ?? '', ENT_QUOTES, 'UTF-8');

    $html = str_replace('<title>معلومات قانونية | Q8Dreams</title>', "<title>{$safeTitle} | Q8Dreams</title>", $html);
    $html = str_replace('<h1 id="legal-title" class="heading-3">...</h1>', "<h1 id=\"legal-title\" class=\"heading-3\">{$safeTitle}</h1>", $html);
    $html = str_replace(
        '<div id="legal-body" class="body-3" style="color: var(--ink-secondary); white-space: pre-line; line-height: 1.9;"></div>',
        "<div id=\"legal-body\" class=\"body-3\" style=\"color: var(--ink-secondary); white-space: pre-line; line-height: 1.9;\">{$safeBody}</div>",
        $html
    );

    if (!empty($settings['scripts']['headCode'])) {
        $html = str_replace('</head>', $settings['scripts']['headCode'] . "\n</head>", $html);
    }
    if (!empty($settings['scripts']['footerCode'])) {
        $html = str_replace('</body>', $settings['scripts']['footerCode'] . "\n</body>", $html);
    }
    header('Content-Type: text/html; charset=utf-8');
    echo $html;
    exit;
}

$slug = $_GET['slug'] ?? 'lp-gift';
$landing = null;
foreach ($landings as $l) {
    if (($l['slug'] ?? '') === $slug) { $landing = $l; break; }
}

if (!$landing || !file_exists(__DIR__ . '/' . $landing['template'])) {
    http_response_code(404);
    exit('Landing page not found');
}

if (empty($landing['published']) && ($_GET['preview'] ?? '') !== '1') {
    http_response_code(404);
    exit('<h2 style="font-family:sans-serif;text-align:center;margin-top:60px;">هذه الصفحة غير منشورة حالياً</h2>');
}

$html = file_get_contents(__DIR__ . '/' . $landing['template']);

// Normalize relative URLs so /p/<slug> works cleanly
$html = preg_replace('/href="\.\/(assets|lp-base\.css|styles\.css)/', 'href="/$1', $html);
$html = preg_replace('/src="\.\/(assets|tracking-config\.js|store-module\.js)/', 'src="/$1', $html);
$html = preg_replace('/data-src="\.\/(assets)/', 'data-src="/$1', $html);
$html = preg_replace('/poster="\.\/(assets)/', 'poster="/$1', $html);
$html = preg_replace('/data-landing="[^"]*"/', 'data-landing="' . htmlspecialchars($landing['slug'], ENT_QUOTES, 'UTF-8') . '"', $html, 1);

$pixelsJson = json_encode($settings['pixels'] ?? new stdClass(), JSON_UNESCAPED_UNICODE);
$landingJson = json_encode(['slug' => $landing['slug'], 'title' => $landing['title'], 'bundles' => $landing['bundles']], JSON_UNESCAPED_UNICODE);

$injectHead = "\n<script>\n  window.Q8_TRACKING_CONFIG = {$pixelsJson};\n  window.Q8_LANDING_DATA = {$landingJson};\n</script>\n" . ($settings['scripts']['headCode'] ?? '') . "\n</head>";
$html = str_replace('</head>', $injectHead, $html);

if (!empty($settings['scripts']['bodyStartCode'])) {
    $html = preg_replace('/<body([^>]*)>/', '<body$1>' . "\n" . $settings['scripts']['bodyStartCode'], $html, 1);
}
if (!empty($settings['scripts']['footerCode'])) {
    $html = str_replace('</body>', $settings['scripts']['footerCode'] . "\n</body>", $html);
}

header('Content-Type: text/html; charset=utf-8');
echo $html;
