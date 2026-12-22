import { useTheme } from '../app/theme';
import { Button } from './Button';
import { Icon } from './Icons';

// APA-A1: el texto y el ícono dicen a qué tema se pasa (luna → oscuro, sol → claro).
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const toDark = theme === 'light';
  return (
    <Button full onClick={toggle}>
      <Icon name={toDark ? 'moon' : 'sun'} size={18} />
      {toDark ? 'Usar tema oscuro' : 'Usar tema claro'}
    </Button>
  );
}
