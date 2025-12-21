import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';

// Configure worker locally (if needed) or rely on CDN/Import
// For Vite, explicit worker import is often needed.
// We'll try the standard import first, and if it fails, fallback to CDN.
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface ParsedContent {
    text: string;
    images: string[];
}

export async function parseFile(file: File): Promise<ParsedContent> {
    const fileType = file.type;
    const fileName = file.name.toLowerCase();

    if (fileType.startsWith('image/')) {
        return parseImage(file);
    } else if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
        return parsePDF(file);
    } else if (
        fileType.includes('sheet') ||
        fileType.includes('excel') ||
        fileName.endsWith('.xlsx') ||
        fileName.endsWith('.xls') ||
        fileName.endsWith('.csv')
    ) {
        return parseSpreadsheet(file);
    } else {
        return parseText(file);
    }
}

async function parseImage(file: File): Promise<ParsedContent> {
    const base64 = await fileToBase64(file);
    return { text: '', images: [base64] };
}

async function parseText(file: File): Promise<ParsedContent> {
    const text = await file.text();
    return { text, images: [] };
}

async function parseSpreadsheet(file: File): Promise<ParsedContent> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'binary' });
                let fullText = '';

                // Read all sheets
                workbook.SheetNames.forEach(sheetName => {
                    const sheet = workbook.Sheets[sheetName];
                    const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
                    const sheetText = json.map((row: any) => row.join(' ')).join('\n');
                    fullText += `--- Sheet: ${sheetName} ---\n${sheetText}\n`;
                });

                resolve({ text: fullText, images: [] });
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = reject;
        reader.readAsBinaryString(file);
    });
}

async function parsePDF(file: File): Promise<ParsedContent> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += `--- Page ${i} ---\n${pageText}\n`;
    }

    // PDF extraction is basic; extracting images is complex and requires rendering to canvas.
    // We stick to text for PDFs for MVP.
    return { text: fullText, images: [] };
}

function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
