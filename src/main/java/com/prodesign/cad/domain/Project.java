package com.prodesign.cad.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "projects", indexes = {
    @Index(name = "idx_project_owner", columnList = "owner_id"),
    @Index(name = "idx_project_created", columnList = "createdAt")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 200)
    @Column(nullable = false, length = 200)
    private String name;

    @Size(max = 1000)
    @Column(length = 1000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ProjectStatus status = ProjectStatus.DRAFT;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private Units units = Units.MILLIMETERS;

    @Column(nullable = false)
    @Builder.Default
    private double scaleNumerator = 1.0;

    @Column(nullable = false)
    @Builder.Default
    private double scaleDenominator = 100.0;

    @Builder.Default
    private double viewportWidth = 1920.0;

    @Builder.Default
    private double viewportHeight = 1080.0;

    @Builder.Default
    private double gridSpacing = 10.0;

    @Builder.Default
    private boolean gridVisible = true;

    @Builder.Default
    private boolean snapEnabled = true;

    @Column(length = 20)
    @Builder.Default
    private String backgroundColor = "#FFFFFF";

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt DESC")
    @Builder.Default
    private List<Snapshot> snapshots = new ArrayList<>();

    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("ordering ASC")
    @Builder.Default
    private List<Layer> layers = new ArrayList<>();

    public enum ProjectStatus {
        DRAFT, ACTIVE, ARCHIVED
    }

    public enum Units {
        MILLIMETERS, CENTIMETERS, METERS, INCHES, FEET
    }

    @Transient
    public String getScaleRatio() {
        return scaleNumerator + ":" + scaleDenominator;
    }
}
