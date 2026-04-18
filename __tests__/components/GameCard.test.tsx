import { render, screen } from '@testing-library/react';
import GameCard from '@/components/GameCard';

const mockGame = {
  appid: 730,
  name: 'Counter-Strike 2',
  playtime_forever: 120,
};

describe('GameCard', () => {
  it('рендерит название игры', () => {
    render(<GameCard game={mockGame} />);
    expect(screen.getByText('Counter-Strike 2')).toBeInTheDocument();
  });

  it('рендерит форматированное время', () => {
    render(<GameCard game={mockGame} />);
    expect(screen.getByText('2 ч.')).toBeInTheDocument();
  });

  it('рендерит обложку с appid в src', () => {
    render(<GameCard game={mockGame} />);
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', expect.stringContaining('730'));
  });

  it('рендерит "< 1 ч." для игр с менее 60 минутами', () => {
    render(<GameCard game={{ ...mockGame, playtime_forever: 0 }} />);
    expect(screen.getByText('< 1 ч.')).toBeInTheDocument();
  });
});
