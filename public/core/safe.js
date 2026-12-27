// أي عملية ممكن تقع أو تعلق تتلف هنا: ترجع البديل ومتوقفش غيرها.
export async function safely(task, fallback, ms = 8000) {
  let timer;
  try {
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); });
    return await Promise.race([Promise.resolve().then(task), timeout]);
  } catch (error) {
    console.error(error);
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
