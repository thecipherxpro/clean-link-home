import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import {
  ChefHat, Bath, Sofa, BedDouble, SprayCan,
  Sparkles, CheckCircle2, ChevronDown, Star,
  Refrigerator, WashingMachine, Shirt, Wind,
  CookingPot, ShowerHead, Package,
} from 'lucide-react';

interface CleaningTasksViewProps {
  numBedrooms: number;
  propertyType: string;
  extras: any[];
  checkedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string, checked: boolean) => void;
}

interface RoomConfig {
  id: string;
  icon: React.ElementType;
  label_en: string;
  label_pt: string;
  color: string;
  bgColor: string;
  tasks: { id: string; label_en: string; label_pt: string }[];
}

const CleaningTasksView = ({
  numBedrooms,
  propertyType,
  extras,
  checkedTasks,
  onToggleTask,
}: CleaningTasksViewProps) => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const [expandedRoom, setExpandedRoom] = useState<string | null>(null);

  const rooms: RoomConfig[] = useMemo(() => {
    const list: RoomConfig[] = [
      {
        id: 'kitchen',
        icon: ChefHat,
        label_en: 'Kitchen',
        label_pt: 'Cozinha',
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-500/10',
        tasks: [
          { id: 'kitchen-surfaces', label_en: 'Wipe countertops & surfaces', label_pt: 'Limpar bancadas e superfícies' },
          { id: 'kitchen-sink', label_en: 'Clean & sanitize sink', label_pt: 'Limpar e desinfetar lava-loiça' },
          { id: 'kitchen-stove', label_en: 'Clean stovetop & oven exterior', label_pt: 'Limpar fogão e exterior do forno' },
          { id: 'kitchen-floor', label_en: 'Sweep & mop floor', label_pt: 'Varrer e lavar chão' },
          { id: 'kitchen-trash', label_en: 'Empty trash & replace bag', label_pt: 'Esvaziar lixo e trocar saco' },
        ],
      },
      {
        id: 'living',
        icon: Sofa,
        label_en: 'Living Room',
        label_pt: 'Sala de Estar',
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-500/10',
        tasks: [
          { id: 'living-dust', label_en: 'Dust all surfaces & shelves', label_pt: 'Limpar pó de superfícies e prateleiras' },
          { id: 'living-vacuum', label_en: 'Vacuum & mop floors', label_pt: 'Aspirar e lavar chão' },
          { id: 'living-cushions', label_en: 'Straighten cushions & furniture', label_pt: 'Arrumar almofadas e mobília' },
          { id: 'living-windows', label_en: 'Clean glass & mirrors', label_pt: 'Limpar vidros e espelhos' },
        ],
      },
      {
        id: 'bathroom',
        icon: Bath,
        label_en: 'Bathroom',
        label_pt: 'Casa de Banho',
        color: 'text-cyan-600 dark:text-cyan-400',
        bgColor: 'bg-cyan-500/10',
        tasks: [
          { id: 'bathroom-toilet', label_en: 'Scrub & sanitize toilet', label_pt: 'Esfregar e desinfetar sanita' },
          { id: 'bathroom-shower', label_en: 'Clean shower/bathtub', label_pt: 'Limpar chuveiro/banheira' },
          { id: 'bathroom-sink', label_en: 'Clean sink & mirror', label_pt: 'Limpar lavatório e espelho' },
          { id: 'bathroom-floor', label_en: 'Mop floor & wipe tiles', label_pt: 'Lavar chão e limpar azulejos' },
          { id: 'bathroom-towels', label_en: 'Fold & arrange towels', label_pt: 'Dobrar e arrumar toalhas' },
        ],
      },
    ];

    for (let i = 1; i <= numBedrooms; i++) {
      list.push({
        id: `bedroom-${i}`,
        icon: BedDouble,
        label_en: `Bedroom ${i}`,
        label_pt: `Quarto ${i}`,
        color: 'text-violet-600 dark:text-violet-400',
        bgColor: 'bg-violet-500/10',
        tasks: [
          { id: `bedroom-${i}-bed`, label_en: 'Make bed & change sheets', label_pt: 'Fazer cama e trocar lençóis' },
          { id: `bedroom-${i}-dust`, label_en: 'Dust furniture & surfaces', label_pt: 'Limpar pó da mobília e superfícies' },
          { id: `bedroom-${i}-vacuum`, label_en: 'Vacuum & mop floor', label_pt: 'Aspirar e lavar chão' },
          { id: `bedroom-${i}-organize`, label_en: 'Organize & tidy up', label_pt: 'Organizar e arrumar' },
        ],
      });
    }

    if (extras.length > 0) {
      const extraTasks = extras.map((extra: any, idx: number) => {
        const name_en = typeof extra === 'string' ? extra : extra?.name_en || extra?.name || `Extra ${idx + 1}`;
        const name_pt = typeof extra === 'string' ? extra : extra?.name_pt || extra?.name || `Extra ${idx + 1}`;
        return { id: `extra-${idx}`, label_en: name_en, label_pt: name_pt };
      });
      list.push({
        id: 'extras',
        icon: Sparkles,
        label_en: 'Extras',
        label_pt: 'Extras',
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        tasks: extraTasks,
      });
    }

    return list;
  }, [numBedrooms, extras, pt]);

  const allTasks = rooms.flatMap(r => r.tasks);
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter(t => checkedTasks[t.id]).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const getRoomProgress = (room: RoomConfig) => {
    const done = room.tasks.filter(t => checkedTasks[t.id]).length;
    return { done, total: room.tasks.length, complete: done === room.tasks.length && room.tasks.length > 0 };
  };

  const toggleRoom = (roomId: string) => {
    setExpandedRoom(prev => prev === roomId ? null : roomId);
  };

  return (
    <div className="space-y-4">
      {/* ── Progress Hero ── */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Progresso Geral' : 'Overall Progress'}
            </p>
            <p className="text-2xl font-black text-foreground tracking-tight mt-0.5">
              {completedTasks}/{totalTasks}
              <span className="text-sm font-semibold text-muted-foreground ml-1.5">
                {pt ? 'tarefas' : 'tasks'}
              </span>
            </p>
          </div>
          {/* Circular progress indicator */}
          <div className="relative h-16 w-16">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32" cy="32" r="28"
                fill="none"
                stroke="hsl(var(--muted))"
                strokeWidth="5"
              />
              <circle
                cx="32" cy="32" r="28"
                fill="none"
                stroke={progressPercent === 100 ? 'hsl(var(--success))' : 'hsl(var(--primary))'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 28}`}
                strokeDashoffset={`${2 * Math.PI * 28 * (1 - progressPercent / 100)}`}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              {progressPercent === 100 ? (
                <CheckCircle2 className="h-6 w-6 text-success" />
              ) : (
                <span className="text-sm font-black text-foreground">{progressPercent}%</span>
              )}
            </div>
          </div>
        </div>
        <Progress value={progressPercent} className="h-1.5 rounded-full" />
      </div>

      {/* ── Room Cards ── */}
      <div className="space-y-2.5">
        {rooms.map((room) => {
          const { done, total, complete } = getRoomProgress(room);
          const isExpanded = expandedRoom === room.id;
          const Icon = room.icon;

          return (
            <motion.div
              key={room.id}
              layout
              className={cn(
                'rounded-2xl border overflow-hidden transition-colors',
                complete
                  ? 'border-success/30 bg-success/5'
                  : 'border-border bg-card'
              )}
            >
              {/* Room Header */}
              <div className="flex items-center p-4 gap-3">
                <button
                  onClick={() => toggleRoom(room.id)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left active:scale-[0.98] transition-transform"
                >
                  <div className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors',
                    complete ? 'bg-success/15' : room.bgColor,
                  )}>
                    {complete ? (
                      <CheckCircle2 className="h-5 w-5 text-success" />
                    ) : (
                      <Icon className={cn('h-5 w-5', room.color)} />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      'text-sm font-bold',
                      complete ? 'text-success' : 'text-foreground'
                    )}>
                      {pt ? room.label_pt : room.label_en}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-1 rounded-full bg-muted/60 overflow-hidden max-w-[100px]">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-300',
                            complete ? 'bg-success' : 'bg-primary'
                          )}
                          style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }}
                        />
                      </div>
                      <span className={cn(
                        'text-[11px] font-semibold',
                        complete ? 'text-success' : 'text-muted-foreground'
                      )}>
                        {done}/{total}
                      </span>
                    </div>
                  </div>

                  <ChevronDown className={cn(
                    'h-4 w-4 text-muted-foreground/50 shrink-0 transition-transform duration-200',
                    isExpanded && 'rotate-180'
                  )} />
                </button>

                {/* Complete All toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const allChecked = room.tasks.every(t => checkedTasks[t.id]);
                    room.tasks.forEach(t => onToggleTask(t.id, !allChecked));
                  }}
                  className={cn(
                    'shrink-0 flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95',
                    complete
                      ? 'bg-success/15 text-success'
                      : 'bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary'
                  )}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {complete ? (pt ? 'Feito' : 'Done') : (pt ? 'Tudo' : 'All')}
                </button>
              </div>

              {/* Expanded Task List */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 space-y-1.5">
                      <div className="h-px bg-border mb-2" />
                      {room.tasks.map((task, idx) => {
                        const checked = !!checkedTasks[task.id];
                        return (
                          <motion.label
                            key={task.id}
                            initial={{ x: -8, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ delay: idx * 0.04 }}
                            className={cn(
                              'flex items-center gap-3 rounded-xl px-3 py-3 cursor-pointer transition-all active:scale-[0.98]',
                              checked
                                ? 'bg-success/8'
                                : 'bg-muted/30 hover:bg-muted/50'
                            )}
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(val) => onToggleTask(task.id, !!val)}
                              className={cn(
                                'h-5 w-5 rounded-md transition-colors',
                                checked && 'border-success data-[state=checked]:bg-success'
                              )}
                            />
                            <span className={cn(
                              'text-sm flex-1 transition-all',
                              checked
                                ? 'line-through text-muted-foreground/60'
                                : 'text-foreground font-medium'
                            )}>
                              {pt ? task.label_pt : task.label_en}
                            </span>
                            {checked && (
                              <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                              >
                                <CheckCircle2 className="h-4 w-4 text-success" />
                              </motion.div>
                            )}
                          </motion.label>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* ── All Done Banner ── */}
      <AnimatePresence>
        {progressPercent === 100 && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="rounded-2xl bg-success/10 border border-success/20 p-5 text-center"
          >
            <Star className="h-8 w-8 text-success mx-auto mb-2" />
            <p className="text-base font-black text-success tracking-tight">
              {pt ? 'Todas as tarefas concluídas! 🎉' : 'All tasks complete! 🎉'}
            </p>
            <p className="text-xs text-success/70 mt-1">
              {pt ? 'Ótimo trabalho! Pode concluir o serviço.' : 'Great job! You can now complete the service.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CleaningTasksView;
