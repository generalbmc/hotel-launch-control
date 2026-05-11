import { expect, test } from "@playwright/test";

test.describe("Ключевые рабочие сценарии", () => {
  test("настройка -> потребность -> бюджет -> заказчик -> совещание", async ({ page }) => {
    await test.step("Настройка проекта", async () => {
      await page.goto("/");
      await page.evaluate(() => {
        window.localStorage.clear();
        window.sessionStorage.clear();
      });
      await page.goto("/setup/project");
      await expect(page.getByRole("heading", { name: "Настройка проекта запуска" })).toBeVisible();

      await page.getByLabel("Название объекта").fill("Курортный отель, Судак");
      await page.getByLabel("Город").fill("Судак");
      await page.getByLabel("Тип объекта").fill("Курортный отель");
      await page.getByLabel("Плановая дата открытия").fill("2026-07-01");
      await page.getByLabel("Текущий статус").fill("Подготовка к запуску");

      await page.getByRole("button", { name: /Шаг 2/ }).click();
      await page.getByLabel("Заказчик / собственник").fill("Заказчик проекта");
      await page.getByLabel("Управляющая компания").fill("UPRO GROUP");
      await page.getByLabel("Руководитель открытия").fill("Руководитель открытия");
      await page.getByLabel("Контакт заказчика").fill("Иван Петров");
      await page.getByLabel("Email заказчика").fill("client@example.com");

      await page.getByRole("button", { name: /Шаг 3/ }).click();
      await page.getByLabel("Дата начала pre-opening").fill("2026-05-01");
      await page.getByLabel("Дата окончания первого операционного периода").fill("2026-12-31");

      await page.getByRole("button", { name: /Шаг 5/ }).click();
      await page.getByRole("button", { name: "Завершить настройку проекта" }).click();

      await expect(page).toHaveURL(/\/dashboard$/);
      await page.waitForFunction(() => {
        const raw = window.localStorage.getItem("hotel-launch-hq-state-v4");
        if (!raw) return false;
        const state = JSON.parse(raw);
        return state.propertySettings?.setupCompleted === true
          && state.propertySettings?.realMode === true
          && state.propertySettings?.demoSeedDisabled === true
          && Array.isArray(state.launchNeeds)
          && state.launchNeeds.length === 0;
      });
      await page.reload();
      await expect(page.getByText("Импортировать потребность")).toBeVisible();
    });

    await test.step("Создать потребность 100 x 4500", async () => {
      await page.getByText("Импортировать потребность").click();
      await expect(page).toHaveURL(/\/launch-needs\/import$/);
      await page.getByRole("link", { name: "Создать вручную" }).click();
      await expect(page).toHaveURL(/\/launch-needs\/new$/);

      await page.getByLabel("Служба", { exact: true }).fill("Служба уборки номерного фонда");
      await page.getByLabel("Категория").fill("OS&E");
      await page.getByLabel("Позиция").fill("Подушки");
      await page.getByLabel("Количество").fill("100");
      await page.getByLabel("Цена за ед.").fill("4500");
      await page.getByLabel("Плательщик").selectOption("Собственник");
      await page.getByLabel("Тип бюджета").selectOption("Бюджет запуска");
      await page.getByRole("button", { name: "Создать позицию" }).click();

      await expect(page).toHaveURL(/\/launch-needs\/.+/);
      await expect(page.getByText("Подушки").first()).toBeVisible();
      await expect(page.getByText(/450\s*000/).first()).toBeVisible();
    });

    await test.step("Создать бюджетную строку и проверить cash gap", async () => {
      await page.getByRole("button", { name: "Создать бюджетную строку" }).click();
      await expect(page.getByText("Бюджетная строка", { exact: true }).first()).toBeVisible();
      await expect(page.getByText("Связанные записи")).toBeVisible();

      await page.goto("/budget/cash-gap");
      await expect(page.getByRole("heading", { name: "Потребность в финансировании" })).toBeVisible();
      await expect(page.getByText(/450\s*000/).first()).toBeVisible();
    });

    await test.step("Передать заказчику и проверить окно заказчика", async () => {
      await page.goto("/launch-needs");
      await page.getByRole("link", { name: "Подушки" }).click();
      await page.getByText("Действия").click();
      await page.getByRole("button", { name: "Передать заказчику" }).click();

      await page.goto("/client-portal");
      await expect(page.getByRole("heading", { name: "Окно заказчика" })).toBeVisible();
      await expect(page.getByText("Подушки").first()).toBeVisible();
      await expect(page.getByText("Ожидает ответа").first()).toBeVisible();
    });

    await test.step("Совещание: повестка -> поручение -> протокол", async () => {
      await page.goto("/meeting");
      await expect(page.getByRole("heading", { name: "Совещание по запуску" })).toBeVisible();

      await page.getByLabel("Вопрос").fill("Согласовать закупку подушек");
      await page.getByLabel("Ответственный").fill("Руководитель открытия");
      await page.getByLabel("Срок").fill("2026-06-15");
      await page.getByLabel("Описание").fill("Нужно подтвердить закупку подушек для номерного фонда.");
      await page.getByRole("button", { name: "Добавить вручную" }).click();

      await expect(page.getByText("Согласовать закупку подушек").first()).toBeVisible();
      await page.getByRole("button", { name: "Поручение" }).first().click();
      await expect(page.getByText("Поручение создано").first()).toBeVisible();

      await page.getByRole("button", { name: "Сформировать протокол совещания" }).first().click();
      await expect(page.getByText("Протокол создан.")).toBeVisible();
      await page.getByRole("link", { name: "Открыть документ" }).click();
      await expect(page).toHaveURL(/\/meeting-minutes\/.+/);
      await expect(page.getByText("Согласовать закупку подушек").first()).toBeVisible();
    });
  });
});
