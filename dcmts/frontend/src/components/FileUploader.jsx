import { useState, useRef } from 'react';

export default function FileUploader({ onFileSelect, accept = '.pdf,.doc,.docx,.jpg,.png', label = 'Upload Document' }) {
    const [dragging, setDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const inputRef = useRef();

    const handleFile = (file) => {
        if (!file) return;
        setSelectedFile(file);
        onFileSelect?.(file);
    };

    const onDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        handleFile(file);
    };

    return (
        <div>
            <label>{label}</label>
            <div
                className={`mt-1 border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${dragging
                        ? 'border-blue-500 bg-blue-900/20'
                        : selectedFile
                            ? 'border-green-600 bg-green-900/10'
                            : 'border-slate-700 hover:border-slate-500 bg-slate-900/30'
                    }`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => inputRef.current?.click()}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept={accept}
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files[0])}
                />
                {selectedFile ? (
                    <div>
                        <div className="text-2xl mb-1">📎</div>
                        <p className="text-sm font-medium text-green-400">{selectedFile.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                        <p className="text-xs text-slate-600 mt-2">Click to change file</p>
                    </div>
                ) : (
                    <div>
                        <div className="text-3xl mb-2">📄</div>
                        <p className="text-sm text-slate-400">Drag & drop or <span className="text-blue-400 underline">browse</span></p>
                        <p className="text-xs text-slate-600 mt-1">{accept}</p>
                    </div>
                )}
            </div>
        </div>
    );
}
