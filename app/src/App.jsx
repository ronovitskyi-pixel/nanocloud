import React, { useState, useEffect } from 'react';

export default function App() {
  const [activeTab, setActiveTab] = useState('playground');
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [prompt, setPrompt] = useState('');
  const [responseOutput, setResponseOutput] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [apiKeys, setApiKeys] = useState([]);
  const [loading, setLoading] = useState(false);

  // Mock static Auth Context mapping
  const mockToken = "nanocloud_live_sk_test_signature_7749x";

  useEffect(() => {
    // Dynamic Fetch for UI Modal Catalog Injection
    fetch('/api/v1/models')
      .then(res => res.json())
      .then(data => {
        if(data.models) {
          setModels(data.models);
          setSelectedModel(data.models[0] || 'gpt-4o');
        }
      }).catch(() => setModels(['gpt-4o', 'claude-3-5-sonnet', 'gemini-1.5-pro']));
  }, []);

  const handleRunPrompt = async () => {
    setLoading(true);
    setResponseOutput("Job dispatched into cluster execution runtime... waiting on worker process completion loop.");
    try {
      const res = await fetch('/api/v1/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mockToken}` },
        body: JSON.stringify({ model: selectedModel, prompt })
      });
      const data = await res.json();
      
      // Poll execution outcome loop
      let done = false;
      while(!done) {
        await new Promise(r => setTimeout(r, 2000));
        const statusRes = await fetch(`/api/v1/jobs/${data.jobId}`, {
          headers: { 'Authorization': `Bearer ${mockToken}` }
        });
        const statusData = await statusRes.json();
        if(statusData.status === 'COMPLETED') {
          setResponseOutput(statusData.response);
          done = true;
        } else if(statusData.status === 'FAILED') {
          setResponseOutput(`Execution Error: ${statusData.error}`);
          done = true;
        }
      }
    } catch (e) {
      setResponseOutput("System encountered programmatic connection failure schema.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Universal Top Branding Header Navigation Banner */}
      <header className="border-b border-slate-800 bg-slate-900/50 px-6 py-4 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 bg-gradient-to-tr from-cyan-500 to-indigo-600 rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center font-bold text-white tracking-wider">N</div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Nanocloud</span>
        </div>
        <nav className="flex space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {['playground', 'api', 'account'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 capitalize ${activeTab === tab ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Feature Layout Switch Routing Framework */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        {activeTab === 'playground' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
            {/* Control Board */}
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-sm">
              <div className="space-y-5">
                <label className="block text-xs font-semibold tracking-widest text-slate-400 uppercase">Target Engine Core</label>
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-left transition-all group"
                >
                  <span className="font-mono text-sm text-cyan-400 group-hover:text-cyan-300">{selectedModel || "Select Model Engine..."}</span>
                  <svg className="h-4 w-4 text-slate-500 group-hover:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold tracking-widest text-slate-400 uppercase">Dynamic Context Payload</label>
                  <textarea
                    className="w-full h-40 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl p-4 text-sm font-light text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500 placeholder-slate-600 transition-all resize-none"
                    placeholder="Enter production automation text parameters..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                </div>
              </div>

              <button
                disabled={loading}
                onClick={handleRunPrompt}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:from-slate-800 disabled:to-slate-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-500/10 transition-all transform active:scale-[0.99] disabled:cursor-not-allowed"
              >
                {loading ? 'Executing Worker Task...' : 'Dispatch Execution Routing'}
              </button>
            </div>

            {/* Structured Telemetry Screen Output Container Panel */}
            <div className="lg:col-span-2 bg-slate-900/20 border border-slate-800/60 rounded-2xl flex flex-col overflow-hidden">
              <div className="border-b border-slate-800/80 px-5 py-3.5 bg-slate-900/40 flex items-center justify-between">
                <span className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Live Output Pipeline Terminal</span>
                <div className="flex space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/40" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/40" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500/40" />
                </div>
              </div>
              <div className="flex-1 p-6 font-mono text-sm overflow-y-auto leading-relaxed text-slate-300 bg-slate-950/40">
                {responseOutput ? (
                  <div className="whitespace-pre-wrap">{responseOutput}</div>
                ) : (
                  <span className="text-slate-600 italic">Awaiting automated run parameter pipeline logs...</span>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm max-w-3xl mx-auto">
            <h2 className="text-lg font-bold mb-2 text-white">Programmatic API Key Operations</h2>
            <p className="text-sm text-slate-400 mb-6">Provision microservice credentials to access worker runtimes from downstream microservices.</p>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between mb-4">
              <code className="text-sm text-cyan-400 font-mono">nanocloud_live_sk_test_signature_7749x</code>
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md font-medium border border-emerald-500/20">Active System Key</span>
            </div>
          </div>
        )}

        {activeTab === 'account' && (
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-sm max-w-3xl mx-auto">
            <h2 className="text-lg font-bold mb-4 text-white">Profile Management & Billing</h2>
            <div className="border-t border-slate-800 pt-4 space-y-4">
              <div className="flex justify-between items-center py-2">
                <div>
                  <p className="text-sm font-medium text-slate-200">Nanocloud Compute Tier Plan</p>
                  <p className="text-xs text-slate-400">Enterprise High-Throughput Concurrency License</p>
                </div>
                <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs px-3 py-1.5 rounded-xl font-semibold">Stripe Verified Tier</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Model Selection Modal Portal Screen Component Overlays */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 max-w-lg w-full rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-slate-800 bg-slate-950/40">
              <input
                type="text"
                placeholder="Filter catalog assets..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-light text-slate-200 focus:outline-none focus:border-cyan-500"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {models.filter(m => m.toLowerCase().includes(searchFilter.toLowerCase())).map((m) => (
                <button
                  key={m}
                  onClick={() => { setSelectedModel(m); setIsModalOpen(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl text-sm font-mono transition-all ${selectedModel === m ? 'bg-gradient-to-r from-cyan-950 to-indigo-950 text-cyan-400 border border-cyan-800/50' : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
