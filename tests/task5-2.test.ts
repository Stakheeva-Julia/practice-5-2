import { afterEach, describe, expect, it, vi } from 'vitest';
import { initApp } from '../src/loading';
import type { AsyncState, BookSource } from '../src/loading';
import type { Book } from '../src/task1-types';
import { createTemporaryMessage } from '../src/temporary-message';

const book: Book = { id: 'b-1', title: 'Дюна', authors: ['Фрэнк Герберт'] };

describe('Асинхронная загрузка', () => {
  // Образец: проверка результата и взаимодействия с зависимостью.
  it('при успешной загрузке обращается к источнику один раз', async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: vi.fn(async () => [book]) };

    await initApp(source, state => states.push(state));

    expect(source.load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });

  // Задание 1: добавьте самостоятельный тест по требованиям README.
it('после отказа загружает книгу только при явном повторном запуске', async () => {
    const states: AsyncState<Book[]>[] = [];
    const load = vi.fn<() => Promise<Book[]>>()
      .mockRejectedValueOnce(new Error('Источник недоступен'))
      .mockResolvedValueOnce([book]);
    const source: BookSource = { load };

    // Первый запуск: одно обращение к источнику, Promise не отклоняется, публикуются loading и error.
    await expect(initApp(source, state => states.push(state))).resolves.toBeUndefined();

    expect(load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
    ]);

    await initApp(source, state => states.push(state));

    expect(load).toHaveBeenCalledTimes(2);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });
});

describe('Временное сообщение', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Образец: синхронный обработчик таймера, виртуальное время.
  it('показывает сообщение сразу и очищает его через заданный интервал', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    expect(texts).toEqual(['Ошибка A']);

    vi.advanceTimersByTime(1000);
    expect(texts).toEqual(['Ошибка A', '']);
  });

  // Задание 2: добавьте собственные тесты, руководствуясь контрактом README.
  // Не меняйте тесты-образцы. Сначала запускайте свои тесты на исходном модуле.
  it('очищает сообщение только по истечении всего интервала', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    vi.advanceTimersByTime(999);
    expect(texts).toEqual(['Ошибка A']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Ошибка A', '']);
  });

  it('продлевает показ после повторного появления сообщения', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    vi.advanceTimersByTime(600);
    message.show(new Error('Ошибка B'));
    expect(texts).toEqual(['Ошибка A', 'Ошибка B']);

    vi.advanceTimersByTime(999);
    expect(texts).toEqual(['Ошибка A', 'Ошибка B']);

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['Ошибка A', 'Ошибка B', '']);
  });

  it('публикует «Неизвестная ошибка» для значения, не являющегося Error', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show('строка вместо ошибки');

    expect(texts).toEqual(['Неизвестная ошибка']);
  });

  it('при ручной очистке отменяет запланированную очистку', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    vi.advanceTimersByTime(400);
    message.clear();
    expect(texts).toEqual(['Ошибка A', '']);

    vi.advanceTimersByTime(600);
    expect(texts).toEqual(['Ошибка A', '']);
  });
});
