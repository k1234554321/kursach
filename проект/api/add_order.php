<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (empty($data['user_id']) || empty($data['items']) || !is_array($data['items'])) {
    echo json_encode(['success' => false, 'message' => 'Некорректные данные заказа']);
    exit;
}

if (empty($data['delivery_address'])) {
    echo json_encode(['success' => false, 'message' => 'Адрес доставки обязателен']);
    exit;
}

try {
    $pdo = getDBConnection();

    $stmt = $pdo->prepare("SELECT id FROM users WHERE id = ?");
    $stmt->execute([$data['user_id']]);
    if (!$stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Пользователь не найден']);
        exit;
    }

    $totalAmount = 0;
    $validItems = [];

    foreach ($data['items'] as $item) {
        if (empty($item['product_id']) || empty($item['quantity']) || $item['quantity'] < 1) {
            continue;
        }

        $stmt = $pdo->prepare("SELECT id, name, price FROM products WHERE id = ?");
        $stmt->execute([$item['product_id']]);
        $product = $stmt->fetch();

        if ($product) {
            $itemTotal = $product['price'] * $item['quantity'];
            $totalAmount += $itemTotal;
            $validItems[] = [
                'product_id' => $item['product_id'],
                'quantity' => $item['quantity'],
                'price' => $product['price']
            ];
        }
    }

    if (empty($validItems)) {
        echo json_encode(['success' => false, 'message' => 'Нет валидных товаров в заказе']);
        exit;
    }

    $stmt = $pdo->prepare("
        INSERT INTO orders (user_id, order_date, total_amount, status, delivery_address, delivery_date)
        VALUES (?, NOW(), ?, 'pending', ?, NULL)
    ");

    $stmt->execute([
        $data['user_id'],
        $totalAmount,
        $data['delivery_address']
    ]);

    $orderId = $pdo->lastInsertId();

    $stmt = $pdo->prepare("
        INSERT INTO order_items (order_id, product_id, quantity, price)
        VALUES (?, ?, ?, ?)
    ");

    foreach ($validItems as $item) {
        $stmt->execute([
            $orderId,
            $item['product_id'],
            $item['quantity'],
            $item['price']
        ]);
    }

    echo json_encode([
        'success' => true,
        'message' => 'Заказ успешно создан',
        'order_id' => $orderId,
        'total_amount' => $totalAmount
    ]);

} catch (PDOException $e) {
    error_log("Ошибка создания заказа: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при создании заказа']);
}
?>
