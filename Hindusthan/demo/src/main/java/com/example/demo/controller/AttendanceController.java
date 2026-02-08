package com.example.demo.controller;

import com.example.demo.model.Attendance;
import com.example.demo.repository.AttendanceRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin("*")
public class AttendanceController {

    @Autowired
    private AttendanceRepository repo;

    // SAVE ATTENDANCE
    @PostMapping("/attendance")
    public Attendance saveAttendance(
            @RequestParam String rollNumber,
            @RequestParam String studentName,
            @RequestParam String status,
            @RequestParam String faceImage,
            @RequestParam String signature) {

        Attendance a = new Attendance();
        a.setRollNumber(rollNumber);
        a.setStudentName(studentName);
        a.setStatus(status);

        // CURRENT DATE + TIME
        String time = LocalDateTime.now()
                .format(DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss"));

        a.setTime(time);
        a.setFaceImage(faceImage);
        a.setSignature(signature);

        return repo.save(a);
    }

    // FETCH ALL ATTENDANCE
    @GetMapping("/attendance")
    public List<Attendance> getAllAttendance() {
        return repo.findAll();
    }
}
