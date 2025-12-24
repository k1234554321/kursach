<?php
require_once '../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не разрешен']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (empty($data['email']) || empty($data['password'])) {
    echo json_encode(['success' => false, 'message' => 'Email и пароль обязательны']);
    exit;
}

try {
    $pdo = getDBConnection();

    $stmt = $pdo->prepare("SELECT id, name, surname, email, phone, password, address, newsletter, registration_date, bonus_points FROM users WHERE email = ?");
    $stmt->execute([$data['email']]);
    $user = $stmt->fetch();

    if (!$user) {
        echo json_encode(['success' => false, 'message' => 'Неверный email или пароль']);
        exit;
    }

    if (!password_verify($data['password'], $user['password'])) {
        echo json_encode(['success' => false, 'message' => 'Неверный email или пароль']);
        exit;
    }

    unset($user['password']);

    echo json_encode([
        'success' => true,
        'message' => 'Вход выполнен успешно',
        'user' => $user
    ]);

} catch (PDOException $e) {
    error_log("Ошибка входа: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Ошибка при входе']);
}
?>

