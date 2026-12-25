export class AppError extends Error {
    status: number
    detail: string
    code?: string | undefined

    constructor(status: number, detail: string, code?: string) {
        super(detail);
        this.status = status;
        this.detail = detail;
        this.code = code;
        this.name = 'AppError';
    }
}
export const HttpError = (status: number, detail: string, code?: string) => {
    return new AppError(status, detail, code)
}

// база данных
export const dbException = HttpError(500, "Ошибка БД");

// signal
export const abortedException = HttpError(408, "Запрос отменен");

// авторизация и токен
export const jwtException = HttpError(401, "Не удалось валидировать токен", 'JWT_INVALID');
export const registrationException = HttpError(409, "Пользователь с таким логином уже существует");
export const authException = HttpError(401, "Неверное имя или пароль");

// редактирование данных пользователя
export const emptyUserDataException = HttpError(400, "Неверные данные пользователя");
export const invalidOldPasswordException = HttpError(401, "Неверный текущий пароль", 'INVALID_OLD_PASSWORD');
export const duplicationPasswordException = HttpError(400, "Новый пароль должен отличаться от текущего");
export const duplicationLoginException = HttpError(400, "Данный логин уже занят!!");

// пользователь
export const userException = HttpError(404, "Пользователь не найден");

// загрузка файлов
export const fileFormatException = HttpError(400, "Неподдерживаемый формат файла");
export const emptyFileDataException = HttpError(400, "Неверные данные");

// документы
export const emptyDocumentException = HttpError(404, "Документ не найден");

//embedding
export const embeddingApiException = HttpError(502, "Ошибка при обращении к AI-сервису");
export const embeddingResponseException = HttpError(502, "AI-сервис вернул некорректный ответ");

//qdrant
export const chunksEmbeddingsMismatchException = HttpError(400, "Количество chunks не совпадает с количеством embeddings", "CHUNKS_EMBEDDINGS_MISMATCH");

//чат
export const emptyChatTitleException = HttpError(500, "Не удалось сгенерировать название чата");
