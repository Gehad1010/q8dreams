<?php
header('Content-Type: application/json; charset=utf-8');

$DATA_DIR = __DIR__ . '/data';
$ORDERS_FILE = $DATA_DIR . '/orders.json';
$SETTINGS_FILE = $DATA_DIR . '/settings.json';
$LANDINGS_FILE = $DATA_DIR . '/landings.json';
$TOKENS_FILE = $DATA_DIR . '/tokens.json';

function ensure_data($DATA_DIR, $ORDERS_FILE, $SETTINGS_FILE, $LANDINGS_FILE, $TOKENS_FILE) {
    if (!is_dir($DATA_DIR)) mkdir($DATA_DIR, 0755, true);
    if (!file_exists($ORDERS_FILE)) file_put_contents($ORDERS_FILE, '[]');
    if (!file_exists($TOKENS_FILE)) file_put_contents($TOKENS_FILE, '[]');

    $defaultBundles = [
        ['qty' => '1', 'label' => 'وسادة واحدة', 'badge' => '', 'price' => '18.00', 'oldPrice' => '24.00'],
        ['qty' => '2', 'label' => 'وسادتان', 'badge' => 'الأكثر طلباً', 'price' => '32.40', 'oldPrice' => '36.00'],
        ['qty' => '3', 'label' => '3 وسادات', 'badge' => 'خصم 15%', 'price' => '45.90', 'oldPrice' => '54.00'],
        ['qty' => '4', 'label' => '4 وسادات', 'badge' => 'وفّر 20 د.ك', 'price' => '52.00', 'oldPrice' => '72.00'],
    ];

    if (!file_exists($LANDINGS_FILE)) {
        $landings = [
            ['slug' => 'lp-pain', 'title' => 'آلام الرقبة والمكاتب', 'template' => 'lp-pain.html', 'published' => true, 'builtIn' => true, 'bundles' => $defaultBundles],
            ['slug' => 'lp-sleep', 'title' => 'النوم العميق', 'template' => 'lp-sleep.html', 'published' => true, 'builtIn' => true, 'bundles' => $defaultBundles],
            ['slug' => 'lp-gift', 'title' => 'العائلة والهدية', 'template' => 'lp-gift.html', 'published' => true, 'builtIn' => true, 'bundles' => $defaultBundles],
        ];
        file_put_contents($LANDINGS_FILE, json_encode($landings, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }

    if (!file_exists($SETTINGS_FILE)) {
        $settings = [
            'adminUsername' => 'admin',
            'adminPassword' => 'q8dreams2026',
            'courierPhone' => '',
            'telegramBotToken' => '',
            'telegramChatId' => '',
            'incompleteNotifyDelaySeconds' => 120,
            'pixels' => ['tiktokPixelId' => '', 'clarityId' => '', 'ga4MeasurementId' => ''],
            'scripts' => ['headCode' => '', 'bodyStartCode' => '', 'footerCode' => ''],
            'legal' => [
                'privacy' => ['title' => 'سياسة الخصوصية', 'body' => "نحترم في متجر Q8Dreams خصوصية بياناتك الشخصية بالكامل.\n\n1. البيانات التي نجمعها: نجمع فقط الاسم ورقم الهاتف وعنوان التوصيل داخل دولة الكويت لغرض تنفيذ طلبك وتوصيله عبر المندوب.\n2. استخدام البيانات: تُستخدم بياناتك حصرياً لتأكيد الطلب، التنسيق للتوصيل خلال 24 ساعة، وخدمة ما بعد البيع."],
                'terms' => ['title' => 'شروط الاستخدام', 'body' => "1. الطلبات متاحة للتوصيل داخل دولة الكويت فقط.\n2. جميع الأسعار بالدينار الكويتي وتشمل التوصيل المجاني.\n3. الدفع عند الاستلام بعد فحص المنتج مع المندوب."],
                'refund' => ['title' => 'سياسة الاستبدال والاسترجاع', 'body' => "1. الفحص قبل الدفع: يحق لك فحص الوسادة مع المندوب قبل الدفع ورفض الاستلام مجاناً.\n2. ضمان العيوب المصنعية: استبدال مجاني فوري عند وجود أي عيب مصنعي."],
                'contact' => ['title' => 'اتصل بنا', 'body' => "متجر Q8Dreams — دولة الكويت\nالتوصيل خلال 24 ساعة يومياً من 9 صباحاً حتى 10 مساءً."],
            ],
        ];
        file_put_contents($SETTINGS_FILE, json_encode($settings, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }
}

ensure_data($DATA_DIR, $ORDERS_FILE, $SETTINGS_FILE, $LANDINGS_FILE, $TOKENS_FILE);
if (defined('Q8_INIT_ONLY')) return;

function read_json_file($file, $fallback) {
    $raw = @file_get_contents($file);
    $decoded = $raw ? json_decode($raw, true) : null;
    return is_array($decoded) ? $decoded : $fallback;
}

function write_json_file($file, $data) {
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

function send_json($code, $data) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function get_bearer_token() {
    $hdr = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (strpos($hdr, 'Bearer ') === 0) return trim(substr($hdr, 7));
    return '';
}

function is_authorized($TOKENS_FILE) {
    $token = get_bearer_token();
    if (!$token) return false;
    $tokens = read_json_file($TOKENS_FILE, []);
    return in_array($token, $tokens, true);
}

function send_telegram($order, $SETTINGS_FILE) {
    $cfg = read_json_file($SETTINGS_FILE, []);
    $bot = $cfg['telegramBotToken'] ?? '';
    $chat = $cfg['telegramChatId'] ?? '';
    if (!$bot || !$chat || ($order['status'] ?? '') !== 'completed') return;

    $cleanPhone = preg_replace('/\D/', '', $order['phone'] ?? '');
    $waLine = strlen($cleanPhone) === 8 ? "\n💬 واتساب مباشر: https://wa.me/965{$cleanPhone}" : '';
    $altLine = (!empty($order['altPhone']) && $order['altPhone'] !== ($order['phone'] ?? '')) ? "\n📞 رقم بديل: {$order['altPhone']}" : '';

    $text = "✅ طلب جديد مكتمل ({$order['orderNumber']})\n" .
        "🏷️ اللاندنج: " . ($order['landing'] ?? 'default') . "\n" .
        "👤 الاسم: " . ($order['name'] ?? '-') . "\n" .
        "📱 الهاتف: " . ($order['phone'] ?? '-') . $altLine . "\n" .
        "📍 العنوان: " . ($order['address'] ?? '-') . "\n" .
        "🛏️ الكمية: " . ($order['qty'] ?? '1') . " وسادة\n" .
        "💰 الإجمالي: " . ($order['total'] ?? '18.00') . " د.ك" . $waLine;

    $ch = curl_init("https://api.telegram.org/bot{$bot}/sendMessage");
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode(['chat_id' => $chat, 'text' => $text, 'disable_web_page_preview' => true]));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 4);
    @curl_exec($ch);
    @curl_close($ch);
}

$method = $_SERVER['REQUEST_METHOD'];
$reqUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$apiPos = strpos($reqUri, '/api/');
$route = $apiPos !== false ? substr($reqUri, $apiPos) : '/';
$body = json_decode(file_get_contents('php://input'), true) ?: [];

if ($method === 'POST' && $route === '/api/admin/login') {
    $settings = read_json_file($SETTINGS_FILE, []);
    if (($body['username'] ?? '') === ($settings['adminUsername'] ?? 'admin') && ($body['password'] ?? '') === ($settings['adminPassword'] ?? 'q8dreams2026')) {
        $token = bin2hex(random_bytes(24));
        $tokens = read_json_file($TOKENS_FILE, []);
        $tokens[] = $token;
        write_json_file($TOKENS_FILE, array_slice($tokens, -20));
        send_json(200, ['token' => $token, 'username' => $settings['adminUsername']]);
    }
    send_json(401, ['error' => 'بيانات الدخول غير صحيحة']);
}

if ($route === '/api/admin/settings') {
    if (!is_authorized($TOKENS_FILE)) send_json(401, ['error' => 'Unauthorized']);
    $current = read_json_file($SETTINGS_FILE, []);
    if ($method === 'GET') send_json(200, ['settings' => $current]);
    if ($method === 'PUT') {
        foreach (['adminUsername', 'adminPassword', 'courierPhone', 'telegramBotToken', 'telegramChatId', 'incompleteNotifyDelaySeconds'] as $k) {
            if (isset($body[$k]) && $body[$k] !== '') $current[$k] = $body[$k];
            elseif ($k === 'courierPhone' && isset($body[$k])) $current[$k] = $body[$k];
            elseif (($k === 'telegramBotToken' || $k === 'telegramChatId') && isset($body[$k])) $current[$k] = $body[$k];
        }
        if (isset($body['pixels'])) $current['pixels'] = array_merge($current['pixels'] ?? [], $body['pixels']);
        if (isset($body['scripts'])) $current['scripts'] = array_merge($current['scripts'] ?? [], $body['scripts']);
        if (isset($body['legal'])) $current['legal'] = array_merge($current['legal'] ?? [], $body['legal']);
        write_json_file($SETTINGS_FILE, $current);
        send_json(200, ['settings' => $current]);
    }
}

if ($route === '/api/admin/landings') {
    if (!is_authorized($TOKENS_FILE)) send_json(401, ['error' => 'Unauthorized']);
    $landings = read_json_file($LANDINGS_FILE, []);
    if ($method === 'GET') send_json(200, ['landings' => $landings]);
    if ($method === 'POST') {
        $slug = strtolower(preg_replace('/[^a-zA-Z0-9-_]/', '-', trim($body['slug'] ?? '')));
        if (!$slug) send_json(400, ['error' => 'الرابط مطلوب بالإنجليزية']);
        foreach ($landings as $l) if ($l['slug'] === $slug) send_json(409, ['error' => 'هذا الرابط مستخدم بالفعل']);
        $newL = [
            'slug' => $slug,
            'title' => trim($body['title'] ?? $slug),
            'template' => in_array($body['template'] ?? '', ['lp-pain.html', 'lp-sleep.html', 'lp-gift.html']) ? $body['template'] : 'lp-gift.html',
            'published' => ($body['published'] ?? true) !== false,
            'builtIn' => false,
            'bundles' => $body['bundles'] ?? [],
        ];
        $landings[] = $newL;
        write_json_file($LANDINGS_FILE, $landings);
        send_json(201, ['landing' => $newL]);
    }
}

if (strpos($route, '/api/admin/landings/') === 0) {
    if (!is_authorized($TOKENS_FILE)) send_json(401, ['error' => 'Unauthorized']);
    $slug = urldecode(substr($route, strlen('/api/admin/landings/')));
    $landings = read_json_file($LANDINGS_FILE, []);
    if ($method === 'PUT') {
        foreach ($landings as &$l) {
            if ($l['slug'] === $slug) {
                if (isset($body['title'])) $l['title'] = trim($body['title']);
                if (isset($body['published'])) $l['published'] = (bool)$body['published'];
                if (isset($body['bundles'])) $l['bundles'] = $body['bundles'];
                write_json_file($LANDINGS_FILE, $landings);
                send_json(200, ['landing' => $l]);
            }
        }
        send_json(404, ['error' => 'Landing not found']);
    }
    if ($method === 'DELETE') {
        $filtered = array_values(array_filter($landings, fn($l) => $l['slug'] !== $slug || !empty($l['builtIn'])));
        write_json_file($LANDINGS_FILE, $filtered);
        send_json(200, ['ok' => true]);
    }
}

if ($route === '/api/orders') {
    $orders = read_json_file($ORDERS_FILE, []);
    if ($method === 'GET') {
        if (!is_authorized($TOKENS_FILE)) send_json(401, ['error' => 'Unauthorized']);
        usort($orders, fn($a, $b) => strcmp($b['updatedAt'] ?? '', $a['updatedAt'] ?? ''));
        send_json(200, ['orders' => $orders]);
    }
    if ($method === 'POST') {
        $now = gmdate('c');
        $sessionId = trim($body['sessionId'] ?? '') ?: bin2hex(random_bytes(8));
        $status = ($body['status'] ?? '') === 'completed' ? 'completed' : 'incomplete';
        $completedCount = count(array_filter($orders, fn($o) => ($o['status'] ?? '') === 'completed'));

        foreach ($orders as &$o) {
            if (($o['sessionId'] ?? '') === $sessionId && ($o['status'] ?? '') === 'incomplete') {
                foreach (['landing', 'product', 'utmSource', 'name', 'phone', 'altPhone', 'governorate', 'address', 'qty', 'total'] as $f) {
                    if (isset($body[$f])) $o[$f] = $body[$f];
                }
                $o['updatedAt'] = $now;
                if ($status === 'completed') {
                    $o['status'] = 'completed';
                    $o['orderNumber'] = 'Q8-' . (1001 + $completedCount);
                    $o['fulfillmentStatus'] = 'جديد';
                    $o['completedAt'] = $now;
                    write_json_file($ORDERS_FILE, $orders);
                    send_telegram($o, $SETTINGS_FILE);
                    send_json(200, ['order' => $o]);
                }
                write_json_file($ORDERS_FILE, $orders);
                send_json(200, ['order' => $o]);
            }
        }

        $newOrder = [
            'id' => bin2hex(random_bytes(12)),
            'sessionId' => $sessionId,
            'landing' => trim($body['landing'] ?? 'default'),
            'product' => trim($body['product'] ?? 'وسادة الفراشة الطبية'),
            'utmSource' => trim($body['utmSource'] ?? ''),
            'orderNumber' => $status === 'completed' ? 'Q8-' . (1001 + $completedCount) : 'LEAD-' . str_pad((string)(count($orders) + 1), 4, '0', STR_PAD_LEFT),
            'name' => trim($body['name'] ?? ''),
            'phone' => trim($body['phone'] ?? ''),
            'altPhone' => trim($body['altPhone'] ?? ''),
            'governorate' => trim($body['governorate'] ?? ''),
            'address' => trim($body['address'] ?? ''),
            'qty' => (string)($body['qty'] ?? '1'),
            'total' => (string)($body['total'] ?? '18.00'),
            'status' => $status,
            'fulfillmentStatus' => $status === 'completed' ? 'جديد' : 'لم يكتمل',
            'createdAt' => $now,
            'updatedAt' => $now,
            'completedAt' => $status === 'completed' ? $now : null,
        ];
        $orders[] = $newOrder;
        write_json_file($ORDERS_FILE, $orders);
        if ($status === 'completed') send_telegram($newOrder, $SETTINGS_FILE);
        send_json(201, ['order' => $newOrder]);
    }
}

if (strpos($route, '/api/orders/') === 0) {
    $id = urldecode(substr($route, strlen('/api/orders/')));
    $orders = read_json_file($ORDERS_FILE, []);
    if ($method === 'GET') {
        foreach ($orders as $o) if ($o['id'] === $id) send_json(200, ['order' => $o]);
        send_json(404, ['error' => 'Order not found']);
    }
    if (!is_authorized($TOKENS_FILE)) send_json(401, ['error' => 'Unauthorized']);
    if ($method === 'PATCH') {
        foreach ($orders as &$o) {
            if ($o['id'] === $id) {
                if (isset($body['fulfillmentStatus'])) $o['fulfillmentStatus'] = $body['fulfillmentStatus'];
                $o['updatedAt'] = gmdate('c');
                write_json_file($ORDERS_FILE, $orders);
                send_json(200, ['order' => $o]);
            }
        }
        send_json(404, ['error' => 'Order not found']);
    }
    if ($method === 'DELETE') {
        $filtered = array_values(array_filter($orders, fn($o) => $o['id'] !== $id));
        write_json_file($ORDERS_FILE, $filtered);
        send_json(200, ['ok' => true]);
    }
}

send_json(404, ['error' => 'API route not found']);
