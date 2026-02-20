import { Document, Paragraph, TextRun, Packer } from 'docx';
import { saveAs } from 'file-saver';

export function exportToMarkdown(content: string, filename: string) {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    saveAs(blob, `${filename}.md`);
}

export async function exportToDocx(content: string, filename: string) {
    const lines = content.split('\n');
    const paragraphs = lines.map(line => new Paragraph({
        children: [new TextRun(line)]
    }));

    const doc = new Document({
        sections: [{ properties: {}, children: paragraphs }]
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `${filename}.docx`);
}

export async function exportToPdf(htmlElement: HTMLElement, filename: string) {
    // Dynamic import to avoid SSR issues
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const html2pdf = (await import('html2pdf.js' as any)).default;

    const opt = {
        margin: 10,
        filename: `${filename}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(htmlElement).save();
}
