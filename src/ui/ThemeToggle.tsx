import { useTheme } from '../app/theme';
import { IconButton } from './IconButton';
import { Icon } from './Icons';

// APA-A1: el ícono muestra a qué tema se pasa (luna → oscuro, sol → claro).
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const toDark = theme === 'light';
  return (
    <IconButton label={toDark ? 'Usar tema oscuro' : 'Usar tema claro'} onClick={toggle}>
      <Icon name={toDark ? 'moon' : 'sun'} />
    </IconButton>
  );
}
