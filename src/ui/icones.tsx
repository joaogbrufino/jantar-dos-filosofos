import {
  Brain,
  CircleX,
  Hand,
  Hourglass,
  Undo2,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import type { EstadoVisivel } from '../engine';

/** Ícone de cada estado: sempre acompanhado de rótulo e cor (nunca só cor). */
export const ICONE_ESTADO: Record<EstadoVisivel, LucideIcon> = {
  pensando: Brain,
  tentando: Hand,
  aguardando: Hourglass,
  falhou: CircleX,
  comendo: UtensilsCrossed,
  devolvendo: Undo2,
};
