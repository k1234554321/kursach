<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$userId = $_GET['user_id'] ?? null;
$status = $_GET['status'] ?? null;
$limit = $_GET['limit'] ?? 10;
$offset = $_GET['offset'] ?? 0;

if (!$userId) {
    echo json_encode(['success' => false, 'message' => 'ID пользователя не указан']);
    exit;
}

try {
    $pdo = getDBConnection();

    $whereConditions = ["o.user_id = ?"];
    $params = [$userId];

    if ($status) {
        $whereConditions[] = "o.status = ?";
        $params[] = $status;
    }

    $whereClause = "WHERE " . implode(" AND ", $whereConditions);

    $stmt = $pdo->prepare("
        SELECT o.id, o.order_date, o.total_amount, o.status, o.delivery_address, o.delivery_date,
               oi.id as item_id, oi.quantity, oi.price,
               p.id as product_id, p.name as product_name, p.image as product_image
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN products p ON oi.product_id = p.id
        $whereClause
        ORDER BY o.order_date DESC
        LIMIT ? OFFSET ?
    ");

    $params[] = $limit;
    $params[] = $offset;

    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $orders = [];
    foreach ($rows as $row) {
        $orderId = $row['id'];

        if (!isset($orders[$orderId])) {
            $orders[$orderId] = [
                'id' => $row['id'],
                'order_date' => $row['order_date'],
                'total_amount' => $row['total_amount'],
                'status' => $row['status'],
                'delivery_address' => $row['delivery_address'],
                'delivery_date' => $row['delivery_date'],
                'items' => []
            ];
        }

        if ($row['item_id']) {
            $orders[$orderId]['items'][] = [
                'id' => $row['item_id'],
                'product_id' => $row['product_id'],
                'product_name' => $row['product_name'],
                'product_image' => $row['product_image'],
                'quantity' => $row['quantity'],
                'price' => $row['price']
            ];
        }
    }

    $orders = array_values($orders);

    $countStmt = $pdo->prepare("
        SELECT COUNT(DISTINCT o.id) as total
        FROM orders o
        $whereClause
    ");
    $countStmt->execute(array_slice($params, 0, -2));
    $totalOrders = $countStmt->fetch()['total'];

    echo json_encode([
        'success' => true,
        'orders' => $orders,
        'total' => $totalOrders
    ]);

} catch (PDOException $e) {
    error_log("Ошибка получения заказов: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при получении заказов']);
}
?>
