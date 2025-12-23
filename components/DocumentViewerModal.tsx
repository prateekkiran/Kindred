
import React from 'react';
import { X, FileText, Download, Printer } from 'lucide-react';
import { ClientDocument } from '../types';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: ClientDocument;
}

const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({ isOpen, onClose, document }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/80 backdrop-blur-sm p-4">
      <div className="bg-stone-100 rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Toolbar */}
        <div className="bg-stone-900 text-white px-6 py-4 flex justify-between items-center shadow-md z-10">
            <div className="flex items-center space-x-3">
                <div className="bg-white/10 p-2 rounded-lg">
                    <FileText size={20} />
                </div>
                <div>
                    <h3 className="font-bold text-sm">{document.name}</h3>
                    <p className="text-xs text-stone-400">
                        {document.type} • Uploaded {new Date(document.uploadDate).toLocaleDateString()}
                    </p>
                </div>
            </div>
            <div className="flex space-x-2">
                <button className="p-2 hover:bg-white/10 rounded-lg transition-colors" title="Print">
                    <Printer size={18} />
                </button>
                <button className="p-2 hover:bg-white/10 rounded-lg transition-colors" title="Download">
                    <Download size={18} />
                </button>
                <div className="w-px h-6 bg-white/20 mx-2 self-center"></div>
                <button onClick={onClose} className="p-2 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors">
                    <X size={20} />
                </button>
            </div>
        </div>

        {/* Content Area (Mock PDF Viewer) */}
        <div className="flex-1 overflow-y-auto p-8 flex justify-center bg-stone-200/50">
            <div className="bg-white shadow-xl w-full max-w-3xl min-h-[1000px] p-12 text-stone-800 font-serif leading-relaxed relative">
                {/* Simulated Letterhead */}
                <div className="border-b-2 border-stone-800 pb-4 mb-8 flex justify-between items-end">
                    <div>
                        <h1 className="text-2xl font-bold text-stone-900 sans-serif">Kindred Clinical Services</h1>
                        <p className="text-xs text-stone-500 mt-1 sans-serif">123 Therapy Lane, Springfield, IL 62704</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm font-bold sans-serif text-stone-400">CONFIDENTIAL</p>
                    </div>
                </div>

                {/* Dynamic Content Injection */}
                {document.contentPreview ? (
                    <div className="whitespace-pre-wrap text-sm">
                        {document.contentPreview}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-stone-300">
                        <FileText size={48} className="mb-4" />
                        <p>No preview available for this file type.</p>
                    </div>
                )}

                {/* Footer */}
                <div className="absolute bottom-8 left-8 right-8 border-t border-stone-200 pt-4 text-center">
                    <p className="text-[10px] text-stone-400 sans-serif">
                        This document contains protected health information (PHI). 
                        Unauthorized disclosure is prohibited by HIPAA regulations.
                    </p>
                    <p className="text-[10px] text-stone-300 sans-serif mt-1">Page 1 of 1</p>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default DocumentViewerModal;
