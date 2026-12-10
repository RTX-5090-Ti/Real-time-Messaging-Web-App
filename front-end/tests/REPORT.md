# Báo cáo tích hợp Playwright E2E — 10/12/2026

## Kết quả lượt chạy cuối

Lệnh: `npx playwright test`, local, 2 workers, không retry. Thời gian khoảng **6 phút 38 giây**. Tổng **70 lượt: 53 passed, 12 failed, 5 skipped**. Exit code 1 phản ánh các lỗi UI còn tồn tại, không phải lỗi cài đặt Playwright.

| Project | Qua | Thất bại | Bỏ qua |
| --- | ---: | ---: | ---: |
| Desktop Chrome | 13 | 0 | 1 |
| Desktop Firefox | 13 | 0 | 1 |
| Desktop WebKit | 8 | 5 | 1 |
| Mobile Chrome — Pixel 5 emulation | 12 | 1 | 1 |
| Mobile Safari — iPhone 13/WebKit emulation | 7 | 6 | 1 |
| Tổng | **53** | **12** | **5** |

Ba ca touch được bỏ qua trên desktop; hai ca hover desktop được bỏ qua trên mobile. Không đánh dấu expected-failure để che các lỗi thực tế.

## Lỗi 1 — Bộ chọn Themes trên WebKit không chọn được theme khác Cosmic

**Ưu tiên: cao đối với khả năng sử dụng Appearance Studio trên WebKit.**

- Tái hiện trên `desktop-webkit` bằng click và `mobile-safari` bằng tap.
- Các lựa chọn thất bại: **Winter, Cyberpunk, Sakura, Deep Ocean, Rainy Night**. Tổng 10 ca thất bại.
- Bước tái hiện: đăng nhập → Settings → Tuỳ chỉnh trò chuyện → Themes → mở Choose theme → chọn một trong năm theme trên.
- Mong đợi: tên bộ chọn đổi sang theme được chọn, preview đổi tương ứng, sau đó có thể áp dụng/lưu.
- Quan sát: bộ chọn không chuyển sang lựa chọn yêu cầu; tên vẫn là Cosmic. Test dừng ở kiểm tra lựa chọn sau 5 giây. Các lượt kiểm tra trước với thời gian chờ 15 giây cũng gặp cùng lỗi.
- Cosmic qua kiểm tra màu bubble, tải ảnh nền và lưu sau reload trên cả năm project. Năm theme còn lại qua đầy đủ trên Chrome, Firefox và Mobile Chrome. **Chưa xác nhận màu/lưu của năm theme đó trên WebKit vì thao tác chọn đã thất bại.**
- Hướng điều tra, chưa phải kết luận nguyên nhân gốc: [ThemePicker.jsx](../src/components/chat/ThemePicker.jsx) tự focus lựa chọn hiện tại và đóng popover ở `onBlur` khi `relatedTarget` nằm ngoài. Cần kiểm tra thứ tự blur/focus/click trên WebKit trước khi sửa.

Tái hiện riêng:

```powershell
npm run test:e2e -- --project=desktop-webkit --grep "theme Winter:"
npm run test:e2e -- --project=mobile-safari --grep "theme Winter:"
```

Bằng chứng của lượt đầy đủ: [screenshot Desktop WebKit](../test-results/chat-theme-Winter-selectio-f964b-round-color-and-persistence-desktop-webkit/test-failed-1.png), [trace Desktop WebKit](../test-results/chat-theme-Winter-selectio-f964b-round-color-and-persistence-desktop-webkit/trace.zip). Các theme và project khác có thư mục riêng trong `test-results`.

## Lỗi 2 — Mở cuộc trò chuyện trên mobile không tự xuống tin mới nhất

**Ưu tiên: trung bình, ảnh hưởng trải nghiệm mở chat.**

- Tái hiện trên `mobile-chrome` và `mobile-safari`; tổng 2 ca thất bại.
- Bước tái hiện: đăng nhập bằng tài khoản có lịch sử dài → từ danh sách mở cuộc trò chuyện → chờ tin nhắn tải xong, không tự cuộn.
- Mong đợi: khung tin nhắn nằm gần đáy, sai số dưới 30px.
- Quan sát lượt cuối: vẫn cách đáy **4331px trên Mobile Chrome**, **4394px trên Mobile Safari** sau thời gian chờ. Lỗi đã xuất hiện ở các lượt trước với thời gian chờ 15 giây.
- Desktop Chrome, Firefox và WebKit qua ca này. Sau khi tự cuộn, nút về tin mới nhất và các ca layout/profile/long press trên mobile đều qua.
- Hướng điều tra: [useMessageListScroll.js](../src/components/chat/ChatWindow/useMessageListScroll.js) và thời điểm chuyển `mobileView` trong [ChatPage.jsx](../src/pages/ChatPage.jsx). Cần xác minh thao tác cuộn có chạy khi khung chat còn `display:none` hoặc trước khi layout ổn định hay không.

Tái hiện riêng:

```powershell
npm run test:e2e -- --project=mobile-chrome --grep "^entry:"
npm run test:e2e -- --project=mobile-safari --grep "^entry:"
```

Bằng chứng: [screenshot Mobile Chrome](../test-results/chat-entry-opening-a-conve-dc7a1-ands-on-its-latest-messages-mobile-chrome/test-failed-1.png), [trace Mobile Chrome](../test-results/chat-entry-opening-a-conve-dc7a1-ands-on-its-latest-messages-mobile-chrome/trace.zip).

## Các luồng đã qua

- Đăng nhập bằng UI, giữ phiên sau reload, khôi phục phiên khi mất access cookie bằng refresh cookie, đăng xuất và kiểm tra lại sau reload: cả 5 project.
- Hai phiên A/B độc lập gửi/nhận hai chiều, xác nhận `message:new` qua transport Socket.IO (WebSocket hoặc polling): cả 5 project.
- Tất cả presets, Custom ở light/dark, thay hue/opacity và lưu lại sau reload: cả 5 project.
- Cosmic: cả 5 project; đủ sáu Themes: Chrome, Firefox, Mobile Chrome.
- Kiểm tra tràn ngang, cuộn, nút về tin mới nhất, mở/đóng View Profile phía trên Conversation Info: cả 5 project, sau bước chuẩn bị vị trí cuộn riêng.
- Long press, hàng 5 cảm xúc, quyền thao tác tin gửi/nhận: cả 2 project mobile.
- Hover và dropdown tin nhắn: cả 3 project desktop.

Các phép đo màu được thực hiện khi khung chat đang hiển thị. Test đợi lịch sử tải xong và thông báo lưu thành công. Mỗi theme có ca riêng để lỗi chọn một theme không chặn kiểm tra các theme còn lại. Ca tự cuộn được tách riêng; những ca khác chủ động đặt vị trí cuộn để không báo lỗi dây chuyền.

## Cấu hình và an toàn dữ liệu

- [playwright.config.js](../playwright.config.js): 5 project, screenshot khi lỗi, trace/video giữ khi lỗi, báo cáo HTML + JSON theo project.
- [chat.spec.js](chat.spec.js), [fixtures.js](support/fixtures.js): các ca E2E và helper chuẩn bị/đo kết quả.
- [global-setup.js](support/global-setup.js), [e2e-server.mjs](../../back-end/scripts/e2e-server.mjs): khởi động backend/Vite local, tạo tài khoản ngẫu nhiên, seed dữ liệu và dọn database chính xác của lượt chạy.
- Scripts trong `package.json`: `test:e2e`, `test:e2e:ui`, `test:e2e:report`. ESLint nhận diện môi trường Node của Playwright; Vitest vẫn tách riêng.
- Lượt cuối dùng database `chat_e2e_d82379385d8648b0a8c3ecc0`. Teardown hoàn tất; kiểm tra chỉ đọc sau chạy trả về **0 collections**. Không sửa/xoá dữ liệu database ứng dụng, không sửa `.env`, không commit/push.
- Giai đoạn E2E không sửa UI hoặc logic nghiệp vụ. Các thay đổi View Profile/animation đã có từ yêu cầu trước đó không thuộc đợt thiết lập test này.
- Hỗ trợ cấu hình staging qua biến môi trường và tệp tài khoản riêng; chặn hai hostname production đã cung cấp. **Chưa chạy staging**, vì lượt này chỉ sử dụng local và dữ liệu tạm.

## Xem kết quả và giới hạn

Kiểm tra bổ sung cuối đợt: **ESLint qua; Vitest 125/125 qua; production build qua**. Vite vẫn cảnh báo bundle JavaScript lớn hơn 500kB, không làm build thất bại. Lần Vitest chạy đồng thời với E2E trước đó có một timeout 5 giây; lượt chạy riêng cuối cùng đã qua mà không sửa test hoặc tăng timeout.

Trong `front-end`, chạy `npm run test:e2e:report`. Báo cáo HTML tại `playwright-report/index.html`; dữ liệu máy đọc tại `test-results/results.json`. Mỗi ca lỗi có screenshot, video, error context và trace. Các tệp này bị Git-ignore và sẽ được thay thế bởi lượt chạy tiếp theo; giữ bản sao riêng nếu cần lưu bằng chứng lâu dài. Trace có thể chứa cookie/thông tin tài khoản test, không công khai chúng.

Hướng dẫn đầy đủ: [README.md](README.md).

WebKit trên Windows và giả lập iPhone **không chứng minh tương thích hoàn toàn với iPhone thật**. Long press WebKit dùng sự kiện touch-pointer tổng hợp; Chromium dùng CDP touch. Kiểm tra cuộn có dùng vị trí scroll của DOM, không đo quán tính vuốt vật lý. Chưa kiểm tra bàn phím iOS thật, hiệu năng trên thiết bị, mạng yếu hoặc triển khai production.
