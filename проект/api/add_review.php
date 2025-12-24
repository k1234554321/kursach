<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (empty($data['user_id']) || empty($data['rating']) || empty($data['comment'])) {
    echo json_encode(['success' => false, 'message' => 'Все обязательные поля должны быть заполнены']);
    exit;
}

if ($data['rating'] < 1 || $data['rating'] > 5) {
    echo json_encode(['success' => false, 'message' => 'Рейтинг должен быть от 1 до 5']);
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

    if (!empty($data['product_id'])) {
        $stmt = $pdo->prepare("SELECT id FROM products WHERE id = ?");
        $stmt->execute([$data['product_id']]);
        if (!$stmt->fetch()) {
            echo json_encode(['success' => false, 'message' => 'Товар не найден']);
            exit;
        }
    }

    $stmt = $pdo->prepare("
        INSERT INTO reviews (user_id, product_id, rating, title, comment, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
    ");

    $stmt->execute([
        $data['user_id'],
        $data['product_id'] ?? null,
        $data['rating'],
        $data['title'] ?? '',
        $data['comment']
    ]);

    $reviewId = $pdo->lastInsertId();

    echo json_encode([
        'success' => true,
        'message' => 'Отзыв успешно добавлен',
        'review_id' => $reviewId
    ]);

} catch (PDOException $e) {
    error_log("Ошибка добавления отзыва: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при добавлении отзыва']);
}
?>
