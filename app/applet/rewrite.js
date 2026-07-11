const fs = require('fs');
let content = fs.readFileSync('src/components/AdminDashboard.tsx', 'utf-8');

// 1. Add state
const stateInsertPos = content.indexOf('const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);');
if (stateInsertPos !== -1) {
  content = content.substring(0, stateInsertPos) + 'const [schedulerMovieTab, setSchedulerMovieTab] = useState<"running" | "upcoming" | "completed">("running");\n  ' + content.substring(stateInsertPos);
}

// 2. Remove movieToDelete state
const movieToDeleteStr = '  const [movieToDelete, setMovieToDelete] = useState<any>(null);\n';
content = content.replace(movieToDeleteStr, '');

// 3. Remove delete modal
const deleteModalStart = content.indexOf('{/* Delete Movie Confirmation Modal */}');
if (deleteModalStart !== -1) {
  let remaining = content.substring(deleteModalStart);
  let exactEnd = remaining.indexOf('</div>\n    </div>\n  </div>');
  if (exactEnd !== -1) {
     content = content.substring(0, deleteModalStart) + remaining.substring(exactEnd);
  }
}

// 4. Rewrite scheduler UI
const schedulerStart = content.indexOf('{/* Active Scheduled Movies Grid */}');
const schedulerEndStr = '                </div>\n              </div>\n            </div>\n          </div>\n        )}\n\n        {activeTab === "reservation" && (';
const schedulerEnd = content.indexOf(schedulerEndStr);

if (schedulerStart !== -1 && schedulerEnd !== -1) {
  const newSchedulerGrid = `{/* Active Scheduled Movies Grid */}
              <div className="space-y-4 pt-2">
                <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                  <button
                    onClick={() => setSchedulerMovieTab("running")}
                    className={\`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer \${schedulerMovieTab === "running" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-white/5 text-slate-400 hover:text-white"}\`}
                  >
                    Running
                  </button>
                  <button
                    onClick={() => setSchedulerMovieTab("upcoming")}
                    className={\`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer \${schedulerMovieTab === "upcoming" ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "bg-white/5 text-slate-400 hover:text-white"}\`}
                  >
                    Upcoming
                  </button>
                  <button
                    onClick={() => setSchedulerMovieTab("completed")}
                    className={\`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer \${schedulerMovieTab === "completed" ? "bg-slate-700/50 text-white border border-white/20" : "bg-white/5 text-slate-400 hover:text-white"}\`}
                  >
                    Completed
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {movies.filter(m => {
                    const showTimeStr = m.show_date && m.show_time ? \`\${m.show_date}T\${m.show_time}\` : m.release_date;
                    const showDate = showTimeStr ? new Date(showTimeStr) : new Date();
                    const durationMins = m.duration || 180;
                    const endTime = new Date(showDate.getTime() + durationMins * 60000);
                    const now = new Date();
                    
                    let status = "upcoming";
                    if (now >= showDate && now <= endTime) status = "running";
                    else if (now > endTime) status = "completed";
                    
                    return status === schedulerMovieTab;
                  }).map((m) => {
                    return (
                      <div key={m.id} className="p-4 bg-white/5 border border-white/10 rounded-xl hover:shadow-md transition-all flex gap-4 text-slate-200">
                        <img 
                          src={m.poster} 
                          alt={m.title} 
                          className="h-28 w-20 object-cover rounded-lg border border-white/10 shrink-0 shadow-lg"
                          referrerPolicy="no-referrer"
                        />
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                              {m.id}
                            </span>
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                              ★ {m.rating || "9.0"}
                            </span>
                            <span className="text-[9px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                              {m.certificate || "UA"}
                            </span>
                          </div>
                          <h4 className="text-xs font-black text-white mt-1 text-ellipsis overflow-hidden whitespace-nowrap">{m.title}</h4>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            📅 Show Date: {m.show_date || m.release_date} | ⏰ Time: {m.show_time || "18:00"}
                          </span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            🗣 {m.language} | ⏳ {m.duration} mins | 🎬 {m.genre}
                          </span>
                          <span className="text-[10px] font-bold text-indigo-400 block">Base Price: ₹{m.price || 150}</span>
                        </div>
                        <div className="flex flex-col gap-2 shrink-0 justify-center">
                          <button
                            onClick={() => {
                              setEditingMovie({
                                ...m,
                                cast: m.cast || ""
                              });
                              setMovieFormOpen(true);
                            }}
                            className="px-4 py-2 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/20 rounded-lg cursor-pointer flex items-center justify-center font-bold text-xs uppercase tracking-wider"
                            title="Edit movie details"
                          >
                            <Sliders size={14} className="mr-1" /> Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
`;
  content = content.substring(0, schedulerStart) + newSchedulerGrid + content.substring(schedulerEnd);
} else {
  console.log("Could not find scheduler UI block");
  console.log("start:", schedulerStart, "end:", schedulerEnd);
}

fs.writeFileSync('src/components/AdminDashboard.tsx', content);
console.log("Done");
