import { act, render, screen } from '@testing-library/react';

import { ConnectivityStatus } from '../ConnectivityStatus';

describe('ConnectivityStatus', () => {
  it('avisa quando a conexão é perdida e remove o aviso ao voltar', async () => {
    render(<ConnectivityStatus />);

    await act(() => window.dispatchEvent(new Event('offline')));
    expect(screen.getByText(/Você está offline/)).toBeInTheDocument();

    await act(() => window.dispatchEvent(new Event('online')));
    expect(screen.queryByText(/Você está offline/)).not.toBeInTheDocument();
  });
});
