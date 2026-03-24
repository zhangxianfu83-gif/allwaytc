import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, parseISO, addDays, differenceInDays, startOfDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, ListTodo, Rabbit } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Batch, Task, TASK_COLORS } from './types';
import { generateTasksForBatch, generateVaccineTasks } from './utils';

export default function App() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [batches, setBatches] = useState<Batch[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchDate, setNewBatchDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  
  const [isVaccineModalOpen, setIsVaccineModalOpen] = useState(false);
  const [vaccineStartDate, setVaccineStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Load data from localStorage
  useEffect(() => {
    const savedBatches = localStorage.getItem('rabbitBatches');
    const savedTasks = localStorage.getItem('rabbitTasks');
    if (savedBatches) setBatches(JSON.parse(savedBatches));
    if (savedTasks) setTasks(JSON.parse(savedTasks));
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem('rabbitBatches', JSON.stringify(batches));
    localStorage.setItem('rabbitTasks', JSON.stringify(tasks));
  }, [batches, tasks]);

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatchName || !newBatchDate) return;

    const newBatch: Batch = {
      id: uuidv4(),
      name: newBatchName,
      matingDate: newBatchDate,
      createdAt: Date.now(),
    };

    const newTasks = generateTasksForBatch(newBatch);

    setBatches([...batches, newBatch]);
    setTasks([...tasks, ...newTasks]);
    setIsModalOpen(false);
    setNewBatchName('');
    setNewBatchDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const handleAddVaccine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaccineStartDate) return;

    const newBatch: Batch = {
      id: uuidv4(),
      name: '全场兔瘟疫苗计划',
      matingDate: vaccineStartDate,
      createdAt: Date.now(),
    };

    const newTasks = generateVaccineTasks(newBatch.id, newBatch.name, vaccineStartDate);

    setBatches([...batches, newBatch]);
    setTasks([...tasks, ...newTasks]);
    setIsVaccineModalOpen(false);
    setVaccineStartDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const toggleTaskCompletion = (taskId: string) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (taskId: string) => {
    setTasks(tasks.filter(t => t.id !== taskId));
  };

  const deleteBatch = (batchId: string) => {
    if (window.confirm('确定要删除这个批次及相关的所有任务吗？')) {
      setBatches(batches.filter(b => b.id !== batchId));
      setTasks(tasks.filter(t => t.batchId !== batchId));
    }
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = monthStart; // We can adjust to show previous month days if needed
  const endDate = monthEnd;
  const dateFormat = "yyyy-MM-dd";

  const days = eachDayOfInterval({
    start: startDate,
    end: endDate
  });

  // Pad the beginning of the month with empty days to align with weekday
  const startDayOfWeek = monthStart.getDay(); // 0 is Sunday
  const paddingDays = Array.from({ length: startDayOfWeek === 0 ? 6 : startDayOfWeek - 1 }).fill(null);
  // Adjust padding if week starts on Monday (1)
  const adjustedPadding = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
  const emptyDays = Array.from({ length: adjustedPadding }).map((_, i) => <div key={`empty-${i}`} className="h-24 border border-gray-100 bg-gray-50/50"></div>);

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const selectedDayTasks = tasks.filter(t => t.date === selectedDateStr).sort((a, b) => {
    if (a.completed === b.completed) return 0;
    return a.completed ? 1 : -1;
  });

  const activeLitters = batches.flatMap(batch => {
    const mDate = startOfDay(new Date(batch.matingDate));
    const sDate = startOfDay(selectedDate);
    const litters = [];
    
    for (let i = 0; i < 10; i++) {
      const cycleMatingDate = addDays(mDate, i * 42);
      const birthDate = addDays(mDate, i * 42 + 30);
      const age = differenceInDays(sDate, birthDate);
      const daysSinceMating = differenceInDays(sDate, cycleMatingDate);
      
      if (daysSinceMating >= 0 && age <= 70) {
        litters.push({
          batchName: batch.name,
          birthDateStr: format(birthDate, 'M月d日'),
          age
        });
      }
    }
    return litters;
  });

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-100 p-2 rounded-lg text-emerald-700">
              <Rabbit size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-stone-800">兔场日程管理</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsVaccineModalOpen(true)}
              className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
            >
              <Plus size={18} />
              <span>新增疫苗计划</span>
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
            >
              <Plus size={18} />
              <span>新增繁育批次</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Calendar Section */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <CalendarIcon size={20} className="text-stone-500" />
                {format(currentDate, 'yyyy年 M月', { locale: zhCN })}
              </h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                  className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <button 
                  onClick={() => setCurrentDate(new Date())}
                  className="px-3 py-1 text-sm font-medium hover:bg-stone-100 rounded-full transition-colors"
                >
                  今天
                </button>
                <button 
                  onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                  className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-7 gap-px mb-2">
                {['一', '二', '三', '四', '五', '六', '日'].map(day => (
                  <div key={day} className="text-center text-sm font-medium text-stone-500 py-2">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {emptyDays}
                {days.map(day => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const dayTasks = tasks.filter(t => t.date === dateStr);
                  const isSelected = isSameDay(day, selectedDate);
                  const isToday = isSameDay(day, new Date());
                  
                  return (
                    <div 
                      key={day.toString()}
                      onClick={() => setSelectedDate(day)}
                      className={`
                        min-h-[100px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col
                        ${isSelected ? 'border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30' : 'border-stone-200 hover:border-emerald-300 hover:bg-stone-50'}
                      `}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`
                          text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full
                          ${isToday ? 'bg-emerald-600 text-white' : 'text-stone-700'}
                        `}>
                          {format(day, 'd')}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="text-xs font-medium text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded-md">
                            {dayTasks.length}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 overflow-y-auto space-y-1 mt-1 no-scrollbar">
                        {dayTasks.slice(0, 3).map(task => (
                          <div 
                            key={task.id} 
                            className={`text-[10px] truncate px-1.5 py-0.5 rounded border ${TASK_COLORS[task.type]} ${task.completed ? 'opacity-50 line-through' : ''}`}
                            title={`${task.batchName}: ${task.title}`}
                          >
                            {task.batchName} {task.title}
                          </div>
                        ))}
                        {dayTasks.length > 3 && (
                          <div className="text-[10px] text-stone-500 pl-1">
                            +{dayTasks.length - 3} 更多
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar / Task List */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden flex flex-col h-[600px]">
              <div className="p-4 border-b border-stone-200 bg-stone-50/50">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <ListTodo size={20} className="text-emerald-600" />
                  {format(selectedDate, 'M月d日', { locale: zhCN })} 任务清单
                </h2>
                <p className="text-sm text-stone-500 mt-1">
                  {selectedDayTasks.length === 0 ? '今天没有安排任务' : `共 ${selectedDayTasks.length} 项任务，已完成 ${selectedDayTasks.filter(t => t.completed).length} 项`}
                </p>
              </div>
              
              {activeLitters.length > 0 && (
                <div className="px-4 pt-4">
                  <h3 className="text-xs font-medium text-stone-500 mb-2 uppercase tracking-wider">当前小兔批次</h3>
                  <div className="flex flex-wrap gap-2">
                    {activeLitters.map((litter, idx) => (
                      <div key={idx} className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5">
                        <Rabbit size={14} />
                        <span>{litter.batchName} ({litter.birthDateStr})</span>
                        <span className="font-bold">{litter.age >= 0 ? `${litter.age}日龄` : '预产期'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 flex-1 overflow-y-auto space-y-3">
                {selectedDayTasks.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-stone-400 space-y-3">
                    <Rabbit size={48} className="opacity-20" />
                    <p>今天可以休息一下</p>
                  </div>
                ) : (
                  selectedDayTasks.map(task => (
                    <div 
                      key={task.id}
                      className={`
                        p-4 rounded-xl border transition-all
                        ${task.completed ? 'bg-stone-50 border-stone-200 opacity-60' : 'bg-white border-stone-200 shadow-sm hover:border-emerald-300'}
                      `}
                    >
                      <div className="flex items-start gap-3">
                        <button 
                          onClick={() => toggleTaskCompletion(task.id)}
                          className={`
                            mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors
                            ${task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-stone-300 hover:border-emerald-500'}
                          `}
                        >
                          {task.completed && <svg viewBox="0 0 14 14" fill="none" className="w-3 h-3"><path d="M3 7.5L5.5 10L11 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-stone-900 truncate block">
                              {task.batchName}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full border ${TASK_COLORS[task.type]}`}>
                              {task.title}
                            </span>
                          </div>
                          <p className={`text-sm ${task.completed ? 'line-through text-stone-400' : 'text-stone-600'}`}>
                            {task.title}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Batch List Summary */}
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
              <h3 className="font-semibold text-stone-800 mb-4">活跃繁育批次</h3>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                {batches.length === 0 ? (
                  <p className="text-sm text-stone-500 text-center py-4">暂无批次</p>
                ) : (
                  batches.map(batch => (
                    <div key={batch.id} className="flex items-center justify-between p-3 rounded-lg border border-stone-100 bg-stone-50">
                      <div>
                        <div className="font-medium text-sm text-stone-800">{batch.name}</div>
                        <div className="text-xs text-stone-500 mt-0.5">配种: {batch.matingDate}</div>
                      </div>
                      <button 
                        onClick={() => deleteBatch(batch.id)}
                        className="text-stone-400 hover:text-red-500 p-1"
                        title="删除批次"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Add Vaccine Modal */}
      {isVaccineModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-stone-100">
              <h2 className="text-xl font-bold text-stone-800">新增母兔疫苗计划</h2>
              <p className="text-sm text-stone-500 mt-1">设置首次注射时间，系统将自动按每84天（两个42天批次）生成后续的疫苗注射任务。</p>
            </div>
            <form onSubmit={handleAddVaccine} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">首次注射日期</label>
                <input 
                  type="date" 
                  required
                  value={vaccineStartDate}
                  onChange={(e) => setVaccineStartDate(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none transition-all"
                />
              </div>
              
              <div className="bg-cyan-50 border border-cyan-100 rounded-lg p-4 mt-6">
                <h4 className="text-sm font-medium text-cyan-800 mb-2">疫苗计划说明：</h4>
                <ul className="text-xs text-cyan-700 space-y-1 list-disc list-inside">
                  <li>将生成连续 5 次的疫苗注射任务（约覆盖14个月）</li>
                  <li>每次任务间隔 84 天（即两个 42 天批次）</li>
                  <li>在日历中以蓝绿色标签显示</li>
                </ul>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsVaccineModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-stone-300 text-stone-700 rounded-lg font-medium hover:bg-stone-50 transition-colors"
                >
                  取消
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg font-medium hover:bg-cyan-700 transition-colors shadow-sm"
                >
                  生成计划
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Batch Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-stone-100">
              <h2 className="text-xl font-bold text-stone-800">新增繁育批次</h2>
              <p className="text-sm text-stone-500 mt-1">输入配种日期，系统将自动生成完整的繁育日程表。</p>
            </div>
            <form onSubmit={handleAddBatch} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">批次名称 / 母兔编号</label>
                <input 
                  type="text" 
                  required
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  placeholder="例如：A区1栋 或 母兔001"
                  className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">配种日期</label>
                <input 
                  type="date" 
                  required
                  value={newBatchDate}
                  onChange={(e) => setNewBatchDate(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-stone-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
              
              <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 mt-6">
                <h4 className="text-sm font-medium text-emerald-800 mb-2">42天模式将自动生成以下日程：</h4>
                <ul className="text-xs text-emerald-700 space-y-1 list-disc list-inside">
                  <li>每次配种前 2 天：单只不带仔母兔注射氯前列醇钠0.5ml</li>
                  <li>配种前 6 天至配种前 1 天：公兔饲喂月子餐20g</li>
                  <li>配种前 6 天至配种后 2 天：加光催情6-22点（第1-9天）</li>
                  <li>产前 7 天（第24天）：母兔打头孢喹肟</li>
                  <li>孕 24 天至仔兔 3 日龄：母兔饲喂月子餐20g</li>
                  <li>第 26 天：放产箱</li>
                  <li>第 27 天：打开产箱门</li>
                  <li>第 29 天：补刨花垫草</li>
                  <li>第 30 天：小产日</li>
                  <li>第 31 天：大产日（仔兔1日龄）</li>
                  <li>第 32 天：催产日、母兔产后消炎、仔兔2日龄匀崽</li>
                  <li>仔兔 4-6 日龄：母兔月子餐每日增加5g（25g-35g）</li>
                  <li>仔兔 5 日龄：匀崽</li>
                  <li>仔兔 6-11 日龄：公兔饲喂月子餐20g</li>
                  <li>仔兔 6-14 日龄：加光催情6-22点（第1-9天）</li>
                  <li>仔兔 7-17 日龄：母兔饲喂月子餐40g</li>
                  <li>仔兔 10 日龄：匀崽</li>
                  <li>仔兔 12 日龄（第42天）：再次配种</li>
                  <li>开/撤产箱门前1天：匀崽</li>
                  <li>仔兔 16-19 日龄：开/撤产箱门（视季节而定）</li>
                  <li>仔兔 18-25 日龄：母兔饲喂月子餐60g</li>
                  <li>仔兔 23 日龄（第53天）：撤产箱挡板</li>
                  <li>仔兔 28 日龄（第58天）：撤产箱</li>
                  <li>仔兔 30 日龄（第60天）：打兔瘟疫苗</li>
                  <li>仔兔 35 日龄（第65天）：分窝</li>
                  <li>仔兔 35-37 日龄：分窝起连续3天呼吸道预防投药</li>
                </ul>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-stone-300 text-stone-700 rounded-lg font-medium hover:bg-stone-50 transition-colors"
                >
                  取消
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors shadow-sm"
                >
                  生成日程
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
