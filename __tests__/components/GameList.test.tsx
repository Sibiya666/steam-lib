import { render, screen } from '@testing-library/react';
import GameList from '@/components/GameList';

const mockGames = [
  { appid: 730, name: 'Counter-Strike 2', playtime_forever: 120 },
  { appid: 570, name: 'Dota 2', playtime_forever: 600 },
  { appid: 440, name: 'Team Fortress 2', playtime_forever: 0 },
];

describe('GameList', () => {
  it('рендерит все игры', () => {
    render(<GameList games={mockGames} />);
    expect(screen.getByText('Counter-Strike 2')).toBeInTheDocument();
    expect(screen.getByText('Dota 2')).toBeInTheDocument();
    expect(screen.getByText('Team Fortress 2')).toBeInTheDocument();
  });

  it('рендерит правильное количество карточек', () => {
    render(<GameList games={mockGames} />);
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(3);
  });

  it('рендерит empty state когда нет игр', () => {
    render(<GameList games={[]} />);
    expect(screen.getByText(/нет игр/i)).toBeInTheDocument();
  });
});
