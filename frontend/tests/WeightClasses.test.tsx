import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { weightClasses } from '../src/api';
import { AuthProvider } from '../src/context/AuthContext';
import App from '../src/App';
import WeightClasses from '../src/pages/WeightClasses';

vi.mock('../src/api', async (orig) => ({
  ...(await orig<typeof import('../src/api')>()),
  weightClasses: { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
  rankings: { get: vi.fn().mockReturnValue(new Promise(() => {})) },
}));

const api = vi.mocked(weightClasses, { partial: true });

const light = { id: 1, name: 'Lahka', minWeight: 57, maxWeight: 63.5 };
const heavy = { id: 2, name: 'Težka', minWeight: 81, maxWeight: 91 };

const apiError = (message: string) => ({ response: { data: { message } } });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

async function renderPage() {
  render(<WeightClasses />);
  await screen.findByText('Lahka');
}

function fillAddForm(name: string, minWeight: string, maxWeight: string) {
  type('Ime', name);
  type('Min. teža (kg)', minWeight);
  type('Maks. teža (kg)', maxWeight);
  click('Dodaj');
}

function clickInRow(rowText: string, button: string) {
  const row = screen.getByText(rowText).closest('tr')!;
  fireEvent.click(within(row).getByRole('button', { name: button }));
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  api.getAll.mockResolvedValue({ data: [light, heavy] });
  api.create.mockResolvedValue({});
  api.update.mockResolvedValue({});
  api.remove.mockResolvedValue({});
});
afterEach(() => cleanup());

describe('WeightClasses – list', () => {
  it('shows the name, minimum and maximum weight of every class', async () => {
    await renderPage();
    const cells = screen.getAllByRole('row').slice(1)
      .map(row => within(row).getAllByRole('cell').slice(0, 3).map(cell => cell.textContent));
    expect(cells).toEqual([['Lahka', '57', '63,5'], ['Težka', '81', '91']]);
  });

  it('shows a message when there are no classes', async () => {
    api.getAll.mockResolvedValue({ data: [] });
    render(<WeightClasses />);
    expect(await screen.findByText('Ni kategorij teže.')).toBeTruthy();
  });

  it('shows an error when the classes cannot be loaded', async () => {
    api.getAll.mockRejectedValue(new Error('Network Error'));
    render(<WeightClasses />);
    expect(await screen.findByText('Kategorij ni bilo mogoče naložiti.')).toBeTruthy();
  });
});

describe('WeightClasses – add', () => {
  it('adds a class, reloads the table and clears the form', async () => {
    await renderPage();
    api.getAll.mockResolvedValue({ data: [light, { id: 3, name: 'Srednja', minWeight: 69.5, maxWeight: 75 }, heavy] });
    fillAddForm(' Srednja ', '69.5', '75');
    expect(await screen.findByText('Srednja')).toBeTruthy();
    expect(api.create).toHaveBeenCalledWith({ name: 'Srednja', minWeight: 69.5, maxWeight: 75 });
    expect(screen.getByText('Kategorija dodana!')).toBeTruthy();
    expect((screen.getByLabelText('Ime') as HTMLInputElement).value).toBe('');
  });

  it('does not send the form without a name', async () => {
    await renderPage();
    fillAddForm('', '69', '75');
    expect(api.create).not.toHaveBeenCalled();
  });

  it('does not send the class twice on a double click', async () => {
    await renderPage();
    fillAddForm('Srednja', '69', '75');
    click('Dodaj');
    expect(await screen.findByText('Kategorija dodana!')).toBeTruthy();
    expect(api.create).toHaveBeenCalledOnce();
  });

  it('shows the API message and keeps the entered data when the class is refused', async () => {
    api.create.mockRejectedValue(apiError('Maksimalna teža mora biti večja od minimalne.'));
    await renderPage();
    fillAddForm('Srednja', '75', '69');
    expect(await screen.findByText('Maksimalna teža mora biti večja od minimalne.')).toBeTruthy();
    expect((screen.getByLabelText('Ime') as HTMLInputElement).value).toBe('Srednja');
  });
});

describe('WeightClasses – edit', () => {
  it('saves the changed class and leaves edit mode', async () => {
    await renderPage();
    clickInRow('Lahka', 'Uredi');
    type('Uredi ime', 'Polvelter');
    type('Uredi maks. težo', '64');
    click('Shrani');
    expect(await screen.findByText('Kategorija shranjena!')).toBeTruthy();
    expect(api.update).toHaveBeenCalledWith(1, { name: 'Polvelter', minWeight: 57, maxWeight: 64 });
    expect(api.getAll).toHaveBeenCalledTimes(2);
    expect(screen.queryByLabelText('Uredi ime')).toBeNull();
  });

  it('shows the API message and stays in edit mode when the change is refused', async () => {
    api.update.mockRejectedValue(apiError('Razpon teže se prekriva z obstoječo kategorijo.'));
    await renderPage();
    clickInRow('Lahka', 'Uredi');
    type('Uredi maks. težo', '85');
    click('Shrani');
    expect(await screen.findByText('Razpon teže se prekriva z obstoječo kategorijo.')).toBeTruthy();
    expect((screen.getByLabelText('Uredi maks. težo') as HTMLInputElement).value).toBe('85');
  });

  it('discards the changes on cancel', async () => {
    await renderPage();
    clickInRow('Lahka', 'Uredi');
    type('Uredi ime', 'Polvelter');
    click('Prekliči');
    expect(screen.getByText('Lahka')).toBeTruthy();
    expect(api.update).not.toHaveBeenCalled();
  });

  it('removes the API message of a refused change on cancel', async () => {
    api.update.mockRejectedValue(apiError('Razpon teže se prekriva z obstoječo kategorijo.'));
    await renderPage();
    clickInRow('Lahka', 'Uredi');
    click('Shrani');
    await screen.findByText('Razpon teže se prekriva z obstoječo kategorijo.');
    click('Prekliči');
    expect(screen.queryByText('Razpon teže se prekriva z obstoječo kategorijo.')).toBeNull();
  });
});

describe('WeightClasses – delete', () => {
  const confirmButton = (name: string) =>
    within(screen.getByRole('dialog')).getByRole('button', { name });

  it('deletes the class only after the confirmation', async () => {
    await renderPage();
    clickInRow('Težka', 'Izbriši');
    expect(api.remove).not.toHaveBeenCalled();
    api.getAll.mockResolvedValue({ data: [light] });
    fireEvent.click(confirmButton('Izbriši'));
    await waitFor(() => expect(screen.queryByText('Težka')).toBeNull());
    expect(api.remove).toHaveBeenCalledWith(2);
  });

  it('does not delete the class when the confirmation is cancelled', async () => {
    await renderPage();
    clickInRow('Težka', 'Izbriši');
    fireEvent.click(confirmButton('Prekliči'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.remove).not.toHaveBeenCalled();
  });

  it('shows the API message and keeps the class when the deletion is refused', async () => {
    api.remove.mockRejectedValue(apiError('Kategorije z dodeljenimi boksarji ni mogoče izbrisati.'));
    await renderPage();
    clickInRow('Težka', 'Izbriši');
    fireEvent.click(confirmButton('Izbriši'));
    expect(await screen.findByText('Kategorije z dodeljenimi boksarji ni mogoče izbrisati.')).toBeTruthy();
    expect(screen.getByText('Težka')).toBeTruthy();
  });
});

describe('WeightClasses – access', () => {
  function renderApp(path: string, role?: string) {
    if (role) {
      localStorage.setItem('token', 'abc');
      localStorage.setItem('user', JSON.stringify({ id: 1, email: 'x@boxrank.si', role }));
    }
    render(<AuthProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></AuthProvider>);
  }

  it('opens the page from the navbar link for an admin', async () => {
    renderApp('/register', 'admin');
    fireEvent.click(screen.getByRole('link', { name: 'Kategorije teže' }));
    expect(await screen.findByRole('heading', { name: 'Kategorije teže' })).toBeTruthy();
  });

  it('hides the link and redirects a promoter to the rankings', async () => {
    renderApp('/admin/weight-classes', 'promoter');
    expect(await screen.findByRole('heading', { name: 'Lestvica boksarjev' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Kategorije teže' })).toBeNull();
  });

  it('redirects a visitor to the login page', () => {
    renderApp('/admin/weight-classes');
    expect(screen.queryByRole('heading', { name: 'Kategorije teže' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Prijava' })).toBeTruthy();
  });
});
