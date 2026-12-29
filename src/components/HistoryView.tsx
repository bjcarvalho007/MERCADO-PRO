import React, { useState } from 'react';
import { ShoppingHistoryRecord } from '../types';
import { 
  Calendar, 
  TrendingUp, 
  Search, 
  Copy, 
  CheckCircle2, 
  DollarSign, 
  ShoppingBag, 
  ChevronRight,
  ArrowUpRight,
  History,
  Sparkles,
  Trash2,
  X,
  Eye
} from 'lucide-react';
import { ConfirmModal } from './ConfirmModal';

interface HistoryViewProps {
  history: ShoppingHistoryRecord[];
  onReuseHistoryList: (record: ShoppingHistoryRecord) => void;
  onDeleteHistoryRecord: (recordId: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onReuseHistoryList,
  onDeleteHistoryRecord,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<ShoppingHistoryRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<ShoppingHistoryRecord | null>(null);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const filtered = history.filter(record => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      record.name.toLowerCase().includes(q) ||
      record.items.some(i => i.name.toLowerCase().includes(q))
    );
  });

  // Calculate stats
  const totalSpentAllTime = history.reduce((sum, h) => sum + (h.totalPaid || h.totalEstimated), 0);
  const averageTrip = history.length > 0 ? totalSpentAllTime / history.length : 0;
  const totalItemsBought = history.reduce((sum, h) => sum + h.boughtItemCount, 0);

  return (
    <div className="space-y-6 pb-24 md:pb-8">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
          Histórico de Compras
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Acompanhe suas compras passadas e evolução de gastos
        </p>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Total Acumulado
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#16A36A]/10 text-[#16A36A] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white block">
            {formatCurrency(totalSpentAllTime)}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            em {history.length} compras concluídas
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Média por Compra
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white block">
            {formatCurrency(averageTrip)}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            valor médio desembolsado
          </span>
        </div>

        <div className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Total de Itens
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white block">
            {totalItemsBought}
          </span>
          <span className="text-[11px] text-gray-400 block mt-1">
            produtos adquiridos
          </span>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Pesquisar histórico por nome da lista ou produto..."
          className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#1D2521] border border-gray-200 dark:border-gray-800 rounded-2xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-hidden focus:border-[#16A36A]"
        />
      </div>

      {/* Past Trips List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white dark:bg-[#1D2521] rounded-3xl border border-dashed border-gray-200 dark:border-gray-800">
          <History className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <h4 className="text-base font-bold text-gray-800 dark:text-gray-200 mb-1">
            Nenhuma compra no histórico
          </h4>
          <p className="text-xs text-gray-400 max-w-xs mx-auto">
            Quando você concluir suas compras no Modo Supermercado, elas aparecerão salvas aqui para consulta e reaproveitamento.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(record => {
            const difference = (record.totalPaid || 0) - record.totalEstimated;
            return (
              <div
                key={record.id}
                className="bg-white dark:bg-[#1D2521] border border-gray-100 dark:border-gray-800 rounded-3xl p-5 shadow-xs transition hover:border-[#16A36A]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-gray-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {record.date}
                    </span>
                    <span className="text-[11px] font-bold text-[#16A36A] bg-[#16A36A]/10 px-2 py-0.5 rounded-full">
                      Concluída
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    {record.name}
                  </h3>

                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {record.boughtItemCount} de {record.itemCount} itens comprados
                    {record.participants && record.participants.length > 0 && ` • Com: ${record.participants.join(', ')}`}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-[11px] text-gray-400 block">Total Efetivo Pago</span>
                    <span className="text-lg font-black text-gray-900 dark:text-white">
                      {formatCurrency(record.totalPaid || record.totalEstimated)}
                    </span>
                    {difference !== 0 && (
                      <span className={`text-[10px] block font-semibold ${difference > 0 ? 'text-[#E05252]' : 'text-[#16A36A]'}`}>
                        {difference > 0 ? `+ ${formatCurrency(difference)} do est.` : `- ${formatCurrency(Math.abs(difference))} de economia`}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedRecord(record)}
                      className="p-2 rounded-xl text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition active:scale-95"
                      title="Ver detalhes dos itens"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onReuseHistoryList(record)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16A36A]/10 hover:bg-[#16A36A] text-[#16A36A] hover:text-white text-xs font-bold transition active:scale-95"
                      title="Criar nova lista idêntica a partir desta compra antiga"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Reaproveitar</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setRecordToDelete(record);
                      }}
                      className="p-2 rounded-xl text-[#E05252] hover:bg-[#E05252]/10 transition active:scale-95"
                      title="Apagar esta compra do histórico"
                      aria-label="Apagar lista do histórico"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal to Delete History Record */}
      <ConfirmModal
        isOpen={!!recordToDelete}
        title="Apagar Registro do Histórico?"
        description={`Deseja realmente apagar o registro da compra "${recordToDelete?.name}" realizada em ${recordToDelete?.date}? Os dados desta compra serão removidos permanentemente.`}
        confirmText="Sim, Apagar"
        cancelText="Cancelar"
        isDestructive={true}
        onConfirm={() => {
          if (recordToDelete) {
            onDeleteHistoryRecord(recordToDelete.id);
            if (selectedRecord?.id === recordToDelete.id) {
              setSelectedRecord(null);
            }
            setRecordToDelete(null);
          }
        }}
        onClose={() => setRecordToDelete(null)}
      />

      {/* Trip Details Modal */}
      {selectedRecord && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setSelectedRecord(null)}
        >
          <div 
            className="w-full max-w-lg bg-white dark:bg-[#1D2521] rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 space-y-4 max-h-[85vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-[#16A36A] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {selectedRecord.date}
                </span>
                <h3 className="font-extrabold text-xl text-gray-900 dark:text-white mt-1">
                  {selectedRecord.name}
                </h3>
                <p className="text-xs text-gray-400">
                  {selectedRecord.boughtItemCount} de {selectedRecord.itemCount} itens comprados
                </p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-black/20 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[11px] text-gray-400 block font-medium">Total Pago na Compra</span>
                <span className="text-xl font-black text-[#16A36A]">
                  {formatCurrency(selectedRecord.totalPaid || selectedRecord.totalEstimated)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-gray-400 block font-medium">Estimado Inicial</span>
                <span className="text-sm font-bold text-gray-500">
                  {formatCurrency(selectedRecord.totalEstimated)}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 divide-y divide-gray-100 dark:divide-gray-800">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider pt-2">
                Itens desta Compra
              </h4>
              {selectedRecord.items.map((item, idx) => (
                <div key={item.id || idx} className="pt-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-gray-800 dark:text-gray-200 block">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                  <span className="font-extrabold text-gray-900 dark:text-white">
                    {formatCurrency((item.unitPrice || 0) * (item.quantity || 1))}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
              <button
                onClick={() => {
                  setRecordToDelete(selectedRecord);
                }}
                className="px-3.5 py-2.5 rounded-xl text-[#E05252] hover:bg-[#E05252]/10 text-xs font-bold transition flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Apagar do Histórico</span>
              </button>
              <button
                onClick={() => {
                  onReuseHistoryList(selectedRecord);
                  setSelectedRecord(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#16A36A] text-white text-xs font-bold hover:bg-[#138a59] transition flex items-center justify-center gap-1.5 shadow-sm shadow-[#16A36A]/20"
              >
                <Copy className="w-4 h-4" />
                <span>Reaproveitar como Nova Lista</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
