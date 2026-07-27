import { screen } from '@testing-library/react';

import { renderWithProviders } from '../../test/render';
import { App } from '../App';

describe('App', () => {
  it('mostra que o projeto Receitas está pronto para a primeira feature', () => {
    renderWithProviders(<App />);

    expect(screen.getByRole('heading', { name: 'Receitas' })).toBeInTheDocument();
    expect(
      screen.getByText('O projeto está pronto para sua primeira feature.'),
    ).toBeInTheDocument();
  });
});
