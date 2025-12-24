<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$category = $_GET['category'] ?? null;
$limit = $_GET['limit'] ?? 10;
$offset = $_GET['offset'] ?? 0;

try {
    $pdo = getDBConnection();

    $whereConditions = [];
    $params = [];

    if ($category) {
        $whereConditions[] = "category = ?";
        $params[] = $category;
    }

    $whereClause = !empty($whereConditions) ? "WHERE " . implode(" AND ", $whereConditions) : "";

    $stmt = $pdo->prepare("
        SELECT id, name, description, price, volume, category, image, stock_quantity, created_at
        FROM products
        $whereClause
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
    ");

    $params[] = $limit;
    $params[] = $offset;

    $stmt->execute($params);
    $products = $stmt->fetchAll();

    echo json_encode([
        'success' => true,
        'products' => $products
    ]);

} catch (PDOException $e) {
    error_log("Ошибка получения продуктов: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при получении продуктов']);
}
?>
