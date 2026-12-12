import { FiInfo } from "react-icons/fi";

export function ParticipantsHeading({ isOrganizer }: { isOrganizer: boolean }) {
  return (
    <section className="hall-hero participants-hero" aria-labelledby="participants-heading">
      <div className="participants-heading">
        <h1 id="participants-heading">Участники</h1>
        <details className="participants-info">
          <summary aria-label="Информация об участниках">
            <FiInfo aria-hidden="true" />
          </summary>
          <div className="participants-info-copy">
            <p>
              Все зарегистрированные участники сообщества, их актуальный
              турнирный тир и ссылки на игровые профили.
            </p>
            {isOrganizer && (
              <p>
                Нажмите на тир игрока, чтобы изменить его данные или отправить
                профиль в архив.
              </p>
            )}
          </div>
        </details>
      </div>
    </section>
  );
}
