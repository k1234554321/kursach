<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (empty($data['id'])) {
    echo json_encode(['success' => false, 'message' => 'ID пользователя не указан']);
    exit;
}

if (empty($data['name']) || empty($data['surname']) || empty($data['email']) || empty($data['phone'])) {
    echo json_encode(['success' => false, 'message' => 'Все обязательные поля должны быть заполнены']);
    exit;
}

if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Некорректный email адрес']);
    exit;
}

try {
    $pdo = getDBConnection();

    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
    $stmt->execute([$data['email'], $data['id']]);
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Email уже используется другим пользователем']);
        exit;
    }

    $stmt = $pdo->prepare("
        UPDATE users
        SET name = ?, surname = ?, email = ?, phone = ?, address = ?, newsletter = ?
        WHERE id = ?
    ");

    $stmt->execute([
        $data['name'],
        $data['surname'],
        $data['email'],
        $data['phone'],
        $data['address'] ?? '',
        isset($data['newsletter']) ? 1 : 0,
        $data['id']
    ]);

    $stmt = $pdo->prepare("SELECT id, name, surname, email, phone, address, newsletter, registration_date, bonus_points FROM users WHERE id = ?");
    $stmt->execute([$data['id']]);
    $user = $stmt->fetch();

    echo json_encode([
        'success' => true,
        'message' => 'Данные успешно обновлены',
        'user' => $user
    ]);

} catch (PDOException $e) {
    error_log("Ошибка обновления пользователя: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при обновлении данных']);
}
?>

