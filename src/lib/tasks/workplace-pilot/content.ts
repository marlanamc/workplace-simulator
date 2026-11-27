import type { Localized, Lang } from '@/lib/task-types';
const l = (en: string, es: string): Localized => ({ en, es });
export const COPY = {
  brand: l('Workplace Simulator', 'Simulador laboral'),
  pilot: l('Guided workplace practice · Pilot', 'Práctica laboral guiada · Piloto'),
  title: l('Prepare a supply order', 'Prepara un pedido de suministros'),
  intro: l('Practice a small inventory sheet and an order email. Leave with a copy of your work.', 'Practica con una pequeña hoja de inventario y un correo de pedido. Al terminar tendrás una copia de tu trabajo.'),
  pace: l('Your pace. No timer. No account needed.', 'A tu ritmo. Sin cronómetro. Sin cuenta.'),
  start: l('Start with keyboard practice', 'Empezar con el teclado'),
  direct: l('Go to the supply order', 'Ir al pedido de suministros'),
  keyboard: l('Getting comfortable with a computer', 'Familiarízate con la computadora'),
  keyboardIntro: l('Capitals, spaces, correcting text, and starting a new line.', 'Mayúsculas, espacios, correcciones y cómo empezar una línea nueva.'),
  reference: l('Earlier lessons · Reference library', 'Lecciones anteriores · Biblioteca de referencia'),
  privacy: l('Work stays on this page only. Refreshing or leaving clears it. Print or download your work before leaving. Use a first name or leave it blank.', 'El trabajo solo permanece en esta página. Se borra al actualizar o salir. Imprime o descarga tu trabajo antes de salir. Usa un nombre de pila o déjalo en blanco.'),
  name: l('First name (optional)', 'Nombre de pila (opcional)'),
  next: l('Your next step', 'Tu siguiente paso'),
  check: l('Check and continue', 'Revisar y continuar'),
  help: l('Help with this step', 'Ayuda con este paso'),
  back: l('Back', 'Atrás'),
  reset: l('Clear work and start again', 'Borrar el trabajo y empezar de nuevo'),
  resetConfirm: l('Clear this practice and its work?', '¿Borrar esta práctica y su trabajo?'),
  notes: l('Practice notepad', 'Bloc de práctica'),
  text: l('Your text', 'Tu texto'),
  sheet: l('Supply order · Practice spreadsheet', 'Pedido de suministros · Hoja de práctica'),
  item: l('Item', 'Artículo'),
  have: l('In stock (boxes)', 'Disponibles (cajas)'),
  need: l('Target (boxes)', 'Meta (cajas)'),
  order: l('Order (boxes)', 'Pedido (cajas)'),
  total: l('Total boxes to order', 'Total de cajas para pedir'),
  email: l('Order email · Draft', 'Correo de pedido · Borrador'),
  to: l('To', 'Para'),
  subject: l('Subject', 'Asunto'),
  message: l('Message', 'Mensaje'),
  review: l('Review your work', 'Revisa tu trabajo'),
  reviewed: l('I checked the items and quantities in my email against my sheet.', 'Revisé los artículos y las cantidades del correo con mi hoja.'),
  support: l('Support during this practice (self-reported)', 'Apoyo durante esta práctica (autodeclarado)'),
  unspecified: l('Not recorded', 'Sin registrar'),
  alone: l('I worked without another person’s help', 'Trabajé sin ayuda de otra persona'),
  advisor: l('I worked with an advisor or classmate', 'Trabajé con un asesor o compañero'),
  finish: l('Confirm practice send', 'Confirmar envío de práctica'),
  complete: l('Your practice record', 'Tu registro de práctica'),
  evidence: l('Inventory quantities checked. Email draft reviewed by the learner; writing quality has not been assessed.', 'Cantidades del inventario verificadas. El estudiante revisó el borrador; no se ha evaluado la calidad de la escritura.'),
  disclaimer: l('Simulated workplace practice. The email is in the simulated Sent folder. Nothing was sent outside this simulator. This is a work sample, not a certification.', 'Práctica laboral simulada. El correo está en la carpeta Enviados simulada. No se envió nada fuera del simulador. Es una muestra de trabajo, no una certificación.'),
  keyboardDone: l('Keyboard text exercises completed', 'Ejercicios de texto con el teclado completados'),
  keyboardSkipped: l('Keyboard practice skipped', 'Práctica de teclado omitida'),
  helpUsed: l('On-screen help opened', 'Se abrió la ayuda en pantalla'),
  yes: l('Yes', 'Sí'), no: l('No', 'No'),
  print: l('Print work and record', 'Imprimir trabajo y registro'),
  download: l('Download work and record', 'Descargar trabajo y registro'),
  revise: l('Revise my email', 'Revisar mi correo'),
  later: l('Next practice: repeat with different supplies or review the email together with an advisor.', 'Próxima práctica: repite con otros suministros o revisa el correo con un asesor.'),
  recipientError: l('Use the practice supplier address: supplies@example.com.', 'Usa la dirección del proveedor de práctica: supplies@example.com.'),
  finishSheet: l('Finish checking the supply sheet first. Your email draft will stay here.', 'Termina de revisar la hoja de suministros primero. Tu borrador permanecerá aquí.'),
  emailError: l('Add a subject and a message before reviewing your email.', 'Agrega un asunto y un mensaje antes de revisar el correo.'),
  reviewError: l('Check your email against the inventory sheet, then mark the review box.', 'Revisa tu correo con la hoja de inventario y marca la casilla de revisión.'),
  keyError: l('Look at the example again. Check capitals, spaces, punctuation, and line breaks. You can keep editing.', 'Mira el ejemplo de nuevo. Revisa mayúsculas, espacios, puntuación y saltos de línea. Puedes seguir editando.'),
  stockError: l('Check this row again: target minus in stock equals the number of boxes to order.', 'Revisa esta fila: la meta menos las cajas disponibles es la cantidad que debes pedir.'),
};
export const KEYBOARD = [
  { goal: l('Hold Shift for the capital H, then type: Hello.', 'Mantén Shift para la H mayúscula y escribe: Hola.'), target: l('Hello.', 'Hola.'), help: l('Click the text area. Hold Shift while pressing H. Release Shift for the other letters. Finish with the period key.', 'Haz clic en el área de texto. Mantén Shift mientras presionas H. Suelta Shift para las otras letras. Termina con la tecla de punto.') },
  { goal: l('Try Caps Lock for OK, turn it off, then type a space and thanks.', 'Prueba Bloq Mayús para OK, desactívalo y escribe un espacio y gracias.'), target: l('OK thanks.', 'OK gracias.'), help: l('Caps Lock keeps capitals on until you press it again. Unlike Shift, you do not hold it down. Your example is OK thanks.', 'Bloq Mayús mantiene las mayúsculas hasta que lo presionas otra vez. No necesitas mantenerlo presionado. El ejemplo es OK gracias.') },
  { goal: l('Correct the extra letter in Helllo. so it reads Hello.', 'Corrige la letra extra en Holaa. para que diga Hola.'), target: l('Hello.', 'Hola.'), initial: l('Helllo.', 'Holaa.'), help: l('Click after the extra letter, or move with the arrow keys. Backspace (Delete on some Macs) removes the letter to the left.', 'Haz clic después de la letra extra o usa las flechas. Retroceso (Delete en algunas Mac) borra la letra a la izquierda.') },
  { goal: l('Type Hello. Press Enter or Return. On the next line, type Thank you.', 'Escribe Hola. Presiona Enter o Return. En la siguiente línea, escribe Gracias.'), target: l('Hello.\nThank you.', 'Hola.\nGracias.'), help: l('Enter or Return starts a new line in this notepad. Space separates words on the same line. There is no time limit.', 'Enter o Return empieza una línea nueva en este bloc. Espacio separa palabras en la misma línea. No hay límite de tiempo.') },
];
export const SUPPLIES = [
  { name: l('Napkins', 'Servilletas'), stock: 3, target: 8 },
  { name: l('Takeout containers', 'Envases para llevar'), stock: 2, target: 6 },
  { name: l('Gloves', 'Guantes'), stock: 4, target: 7 },
];
export const STEPS = {
  inventory: l('Type how many boxes to order, then press Enter.', 'Escribe cuántas cajas necesitas pedir y presiona Enter.'),
  inventoryHelp: l('For example, a target of 10 boxes with 6 in stock means ordering 4 boxes. You may use a calculator or ask for help.', 'Por ejemplo, una meta de 10 cajas con 6 disponibles significa pedir 4 cajas. Puedes usar una calculadora o pedir ayuda.'),
  email: l('Open the WorkMail tab and choose Compose.', 'Abre la pestaña WorkMail y elige Redactar.'),
  emailCompose: l('Write to supplies@example.com. Request each item and its quantity. Choose Send when ready.', 'Escribe a supplies@example.com. Pide cada artículo y su cantidad. Elige Enviar cuando termines.'),
  emailHelp: l('Use a short subject. Greet the supplier, list the three items and quantities, then close politely. Use your own words.', 'Usa un asunto breve. Saluda al proveedor, enumera los tres artículos y cantidades y termina con cortesía. Usa tus propias palabras.'),
  review: l('Compare your email with the sheet. You can go back to edit before finishing.', 'Compara el correo con la hoja. Puedes volver para editar antes de terminar.'),
  complete: l('Your work is ready to keep. Print or download it before leaving this page.', 'Tu trabajo está listo para guardar. Imprímelo o descárgalo antes de salir de esta página.'),
};
/** Bounded spreadsheet formulas; never evaluate learner input as code. */
export function orderValue(value: string, row: number): number {
  const raw = value.trim();
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Number(raw);
  if (raw.replace(/\s/g, '').toUpperCase() === `=C${row + 2}-B${row + 2}`) return SUPPLIES[row].target - SUPPLIES[row].stock;
  return NaN;
}
export function correctOrder(value: string, row: number): boolean {
  return !!value.trim() && orderValue(value, row) === SUPPLIES[row]?.target - SUPPLIES[row]?.stock;
}
export function correctKeyboard(value: string, index: number, lang: Lang): boolean {
  return value.replace(/\r\n/g, '\n').trim() === KEYBOARD[index]?.target[lang];
}
export function emailReady(subject: string, message: string): boolean {
  return !!subject.trim() && !!message.trim();
}
