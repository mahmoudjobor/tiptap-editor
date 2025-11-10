import { saveAs } from 'file-saver';

/**
 * Convert HTML to Markdown format
 */
function htmlToMarkdown(html) {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  const convertInlineFormatting = element => {
    let result = '';
    
    const processNode = node => {
      if (node.nodeType === Node.TEXT_NODE) {
        result += node.textContent;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const tagName = node.tagName.toLowerCase();
        const textContent = node.textContent || '';

        switch (tagName) {
          case 'strong':
          case 'b':
            result += `**${textContent}**`;
            break;
          case 'em':
          case 'i':
            result += `*${textContent}*`;
            break;
          case 'u':
            result += `__${textContent}__`;
            break;
          case 'code':
            result += `\`${textContent}\``;
            break;
          case 'a':
            const href = node.getAttribute('href') || '#';
            result += `[${textContent}](${href})`;
            break;
          case 'mark':
            result += `==${textContent}==`;
            break;
          case 's':
          case 'strike':
          case 'del':
            result += `~~${textContent}~~`;
            break;
          default:
            Array.from(node.childNodes).forEach(processNode);
            break;
        }
      }
    };

    Array.from(element.childNodes).forEach(processNode);
    return result;
  };

  const convertElement = (element, depth = 0) => {
    const tagName = element.tagName?.toLowerCase();
    
    if (!tagName) {
      return element.textContent || '';
    }

    switch (tagName) {
      case 'h1':
        return `# ${convertInlineFormatting(element)}\n\n`;
      case 'h2':
        return `## ${convertInlineFormatting(element)}\n\n`;
      case 'h3':
        return `### ${convertInlineFormatting(element)}\n\n`;
      case 'h4':
        return `#### ${convertInlineFormatting(element)}\n\n`;
      case 'h5':
        return `##### ${convertInlineFormatting(element)}\n\n`;
      case 'h6':
        return `###### ${convertInlineFormatting(element)}\n\n`;

      case 'p': {
        const formattedText = convertInlineFormatting(element);
        if (!formattedText.trim()) return '\n';
        return `${formattedText}\n\n`;
      }

      case 'br':
        return '\n';

      case 'blockquote': {
        const lines = convertInlineFormatting(element).split('\n');
        return lines.map(line => line.trim() ? `> ${line}` : '>').join('\n') + '\n\n';
      }

      case 'ul': {
        let listMarkdown = '';
        const listItems = element.querySelectorAll('li');
        listItems.forEach(item => {
          const indent = '  '.repeat(depth);
          listMarkdown += `${indent}- ${convertInlineFormatting(item)}\n`;
        });
        return listMarkdown + '\n';
      }

      case 'ol': {
        let listMarkdown = '';
        const listItems = element.querySelectorAll('li');
        listItems.forEach((item, index) => {
          const indent = '  '.repeat(depth);
          listMarkdown += `${indent}${index + 1}. ${convertInlineFormatting(item)}\n`;
        });
        return listMarkdown + '\n';
      }

      case 'table': {
        let tableMarkdown = '';
        const rows = element.querySelectorAll('tr');
        
        if (rows.length === 0) return '';

        rows.forEach((row, rowIndex) => {
          const cells = row.querySelectorAll('td, th');
          const cellTexts = Array.from(cells).map(cell => {
            return convertInlineFormatting(cell).replace(/\|/g, '\\|');
          });

          tableMarkdown += `| ${cellTexts.join(' | ')} |\n`;

          if (rowIndex === 0) {
            const separators = cellTexts.map(() => '---');
            tableMarkdown += `| ${separators.join(' | ')} |\n`;
          }
        });

        return tableMarkdown + '\n';
      }

      case 'hr':
        return '---\n\n';

      case 'div': {
        if (element.hasAttribute('data-type') && element.getAttribute('data-type') === 'page-break') {
          return '\n---\n\n';
        }

        let divMarkdown = '';
        Array.from(element.children).forEach(child => {
          divMarkdown += convertElement(child, depth);
        });
        return divMarkdown;
      }

      case 'pre': {
        const codeElement = element.querySelector('code');
        if (codeElement) {
          const language = codeElement.className.replace('language-', '') || '';
          const code = codeElement.textContent || '';
          return `\`\`\`${language}\n${code}\n\`\`\`\n\n`;
        }
        return `\`\`\`\n${element.textContent}\n\`\`\`\n\n`;
      }

      case 'img': {
        const src = element.getAttribute('src') || '';
        const alt = element.getAttribute('alt') || '';
        const title = element.getAttribute('title') || '';
        return title ? `![${alt}](${src} "${title}")` : `![${alt}](${src})`;
      }

      default: {
        let childMarkdown = '';
        Array.from(element.children).forEach(child => {
          childMarkdown += convertElement(child, depth);
        });
        return childMarkdown || element.textContent || '';
      }
    }
  };

  let markdown = '';
  Array.from(tempDiv.children).forEach(child => {
    markdown += convertElement(child);
  });

  markdown = markdown.replace(/\n{3,}/g, '\n\n');
  return markdown.trim();
}

/**
 * Export TipTap editor content as Markdown file
 */
export function exportToMarkdown(editor, filename = 'document.md') {
  try {
    if (!editor) {
      throw new Error('Editor instance is required');
    }

    const htmlContent = editor.getHTML();
    
    if (!htmlContent || htmlContent.trim() === '<p></p>') {
      throw new Error('No content to export');
    }

    const markdownContent = htmlToMarkdown(htmlContent);
    
    if (!markdownContent.trim()) {
      throw new Error('Failed to convert content to Markdown');
    }

    const blob = new Blob([markdownContent], { 
      type: 'text/markdown;charset=utf-8' 
    });
    
    saveAs(blob, filename);
    
    return {
      success: true,
      content: markdownContent,
      message: 'Markdown exported successfully'
    };
    
  } catch (error) {
    console.error('Markdown export error:', error);
    return {
      success: false,
      error: error.message,
      message: 'Failed to export Markdown'
    };
  }
}

export { htmlToMarkdown };