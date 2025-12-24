<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$productId = $_GET['product_id'] ?? null;
$rating = $_GET['rating'] ?? null;
$limit = $_GET['limit'] ?? 10;
$offset = $_GET['offset'] ?? 0;

try {
    $pdo = getDBConnection();

    $whereConditions = [];
    $params = [];

    if ($productId) {
        $whereConditions[] = "r.product_id = ?";
        $params[] = $productId;
    }

    if ($rating) {
        $whereConditions[] = "r.rating = ?";
        $params[] = $rating;
    }

    $whereClause = !empty($whereConditions) ? "WHERE " . implode(" AND ", $whereConditions) : "";

    $stmt = $pdo->prepare("
        SELECT r.id, r.rating, r.title, r.comment, r.created_at, r.helpful_votes,
               u.name, u.surname, p.name as product_name
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        LEFT JOIN products p ON r.product_id = p.id
        $whereClause
        ORDER BY r.created_at DESC
        LIMIT ? OFFSET ?
    ");

    $params[] = $limit;
    $params[] = $offset;

    $stmt->execute($params);
    $reviews = $stmt->fetchAll();

    $statsStmt = $pdo->prepare("
        SELECT rating, COUNT(*) as count
        FROM reviews r
        $whereClause
        GROUP BY rating
        ORDER BY rating DESC
    ");

    $statsParams = array_slice($params, 0, -2);
    $statsStmt->execute($statsParams);
    $ratingStats = $statsStmt->fetchAll(PDO::FETCH_KEY_PAIR);

    $countStmt = $pdo->prepare("
        SELECT COUNT(*) as total
        FROM reviews r
        $whereClause
    ");
    $countStmt->execute($statsParams);
    $totalReviews = $countStmt->fetch()['total'];

    $avgStmt = $pdo->prepare("
        SELECT AVG(rating) as average
        FROM reviews r
        $whereClause
    ");
    $avgStmt->execute($statsParams);
    $averageRating = round($avgStmt->fetch()['average'], 1);

    echo json_encode([
        'success' => true,
        'reviews' => $reviews,
        'stats' => [
            'total' => $totalReviews,
            'average' => $averageRating,
            'rating_breakdown' => $ratingStats
        ]
    ]);

} catch (PDOException $e) {
    error_log("Ошибка получения отзывов: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при получении отзывов']);
}
?>
