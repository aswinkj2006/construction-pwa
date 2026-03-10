import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import type { ProjectStage } from '../../types';
import { cn } from '../../lib/utils';

interface Props {
    stages: ProjectStage[];
    compact?: boolean;
}

export const StageProgressBar = ({ stages, compact = false }: Props) => {
    if (stages.length === 0) return null;

    const completedWeight = stages
        .filter((s) => s.status === 'completed')
        .reduce((sum, s) => sum + s.weight, 0);

    return (
        <div className="space-y-4">
            {/* Overall bar */}
            <div>
                <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-500">Overall Completion</span>
                    <span className="text-sm font-bold text-slate-800">{completedWeight}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-700"
                        style={{ width: `${completedWeight}%` }}
                    />
                </div>
            </div>

            {/* Stage Steps */}
            <div className={cn('flex items-start gap-0', compact ? 'overflow-x-auto pb-1' : 'flex-wrap gap-y-3')}>
                {stages.map((stage, idx) => (
                    <div key={stage.id} className="flex items-center flex-1 min-w-[80px]">
                        <div className="flex flex-col items-center text-center flex-1">
                            {/* Icon */}
                            <div className={cn(
                                'flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors shrink-0',
                                stage.status === 'completed'
                                    ? 'border-green-500 bg-green-500 text-white'
                                    : stage.status === 'in-progress'
                                        ? 'border-blue-500 bg-blue-50 text-blue-600'
                                        : 'border-slate-200 bg-white text-slate-300'
                            )}>
                                {stage.status === 'completed' ? (
                                    <CheckCircle2 className="h-4 w-4" />
                                ) : stage.status === 'in-progress' ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Circle className="h-4 w-4" />
                                )}
                            </div>

                            {/* Label */}
                            {!compact && (
                                <div className="mt-1.5 max-w-[90px]">
                                    <p className={cn(
                                        'text-xs font-medium leading-tight line-clamp-2',
                                        stage.status === 'completed' ? 'text-green-700' :
                                            stage.status === 'in-progress' ? 'text-blue-700' :
                                                'text-slate-400'
                                    )}>
                                        {stage.name}
                                    </p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{stage.weight}%</p>
                                    {stage.status === 'in-progress' && (
                                        <span className="mt-1 inline-block rounded-full bg-blue-100 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700 uppercase tracking-wide">
                                            In Progress
                                        </span>
                                    )}
                                    {stage.status === 'completed' && stage.completedAt && (
                                        <p className="text-[9px] text-green-600 mt-0.5">
                                            {new Date(stage.completedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Connector line */}
                        {idx < stages.length - 1 && (
                            <div className={cn(
                                'h-0.5 flex-1 mx-1 mt-0 transition-colors',
                                stages[idx + 1].status !== 'pending' ? 'bg-green-400' : 'bg-slate-200'
                            )}
                                style={{ marginTop: compact ? 0 : '-24px' }}
                            />
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};
