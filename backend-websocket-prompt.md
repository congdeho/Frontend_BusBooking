# Hướng dẫn cấu hình WebSocket cho backend Spring Boot để hỗ trợ đặt vé realtime

## 1. Thêm dependency WebSocket cho Spring Boot

```xml
<!-- Thêm vào pom.xml -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
```

## 2. Cấu hình WebSocket (STOMP)

```java
// WebSocketConfig.java
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws/seats").setAllowedOriginPatterns("*").withSockJS();
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }
}
```

## 3. Controller nhận giữ ghế/đặt ghế và broadcast trạng thái

```java
// SeatWebSocketController.java
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class SeatWebSocketController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    // Nhận giữ ghế từ client
    @MessageMapping("/hold-seat")
    public void holdSeat(HoldSeatMessage message) {
        // Xử lý logic giữ ghế (cập nhật trạng thái ghế trong DB/cache)
        // Sau đó broadcast trạng thái mới cho tất cả client cùng chuyến
        SeatUpdateMessage update = ...; // tạo message chứa trạng thái ghế mới
        messagingTemplate.convertAndSend("/topic/seats/" + message.getScheduleId(), update);
    }

    // Nhận đặt ghế thành công từ client
    @MessageMapping("/booked-seats")
    public void bookedSeats(BookedSeatsMessage message) {
        // Xử lý logic đặt ghế (cập nhật DB)
        // Broadcast trạng thái mới
        SeatUpdateMessage update = ...;
        messagingTemplate.convertAndSend("/topic/seats/" + message.getScheduleId(), update);
    }
}
```

## 4. Định nghĩa các message DTO (HoldSeatMessage, BookedSeatsMessage, SeatUpdateMessage)

```java
// HoldSeatMessage.java
public class HoldSeatMessage {
    private Long scheduleId;
    private Long seatId;
    // getter/setter
}

// BookedSeatsMessage.java
public class BookedSeatsMessage {
    private Long scheduleId;
    private List<Long> seatIds;
    // getter/setter
}

// SeatUpdateMessage.java
public class SeatUpdateMessage {
    private Long scheduleId;
    private List<SeatDTO> seats;
    // getter/setter
}
```

## 5. Frontend kết nối qua SockJS + STOMP

- Sử dụng endpoint `/ws/seats` và subscribe `/topic/seats/{scheduleId}`.
- Khi giữ ghế: gửi message tới `/app/hold-seat`.
- Khi đặt ghế: gửi message tới `/app/booked-seats`.

## 6. Ghi chú

- Khi có thay đổi trạng thái ghế, backend cần broadcast trạng thái mới cho tất cả client đang subscribe chuyến đó.
- Có thể dùng Redis hoặc cache để quản lý trạng thái giữ ghế tạm thời.
- Đảm bảo bảo mật, xác thực người dùng khi đặt vé.

---

**Tóm tắt:**  
- Cấu hình WebSocket endpoint `/ws/seats` với STOMP.
- Khi client giữ ghế hoặc đặt ghế, gửi message lên backend.
- Backend xử lý và broadcast trạng thái mới về `/topic/seats/{scheduleId}` cho tất cả client.
