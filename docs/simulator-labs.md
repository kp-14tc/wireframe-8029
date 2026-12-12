# Workbench lab models

## Motor and feedback bench

The nominal 12 V profiles use REV's published NEO Vortex stall current (211 A), stall torque (3.6 N·m), free speed (6,784 rpm), and free current (3.6 A), and West Coast Products' published Kraken X60 trapezoidal profile (366 A, 7.09 N·m, 6,000 rpm, 2 A, respectively). The SPARK MAX profiles use REV’s published NEO V1.1 values (105 A, 2.6 N·m, 5,676 rpm, 1.8 A) and NEO 550 values (100 A, 0.97 N·m, 11,000 rpm, 1.4 A). Each profile uses the model’s stated nominal voltage and compatible controller label. The model uses the same steady-state calculations for both virtual controllers. It does not model the vendor-specific current-limit, commutation, or firmware behavior.

- Winding resistance is nominal voltage divided by stall current.
- Torque constant is stall torque divided by stall current minus free current.
- The back-EMF coefficient is nominal voltage less the free-current winding drop, divided by free speed.
- For a given command and load, available voltage is supply voltage times absolute duty. The virtual winding current is bounded by winding resistance, the configured current limit, and mechanical demand. If the available torque cannot support the specified load, the model stalls.
- Supply current is winding current times ideal effective duty. The latter reduces under the virtual current limit at stall. This ignores switching, commutation, and regulator losses. Estimated mechanical power is torque times angular velocity.
- The winding-temperature exercise integrates a lumped heat capacity of 65 J/°C with a linear 0.65 W/°C ambient loss from 22 °C. Both coefficients are illustrative and are not measurements or permitted hardware limits.
- Each step advances motion and temperature by 50 ms. Velocity mode calculates the duty needed for the requested speed and load, then corrects for the measured speed error. Position mode targets 60% of the remaining angle per step and follows the shortest turn for an absolute encoder. Both modes apply the selected voltage and current limits. The operating-point preview updates immediately, while the encoder shows the result of the last step. A zero duty command applies the selected Coast or Brake decay.

[REV NEO V1.1 specifications](https://docs.revrobotics.com/brushless/neo/v1.1) · [REV NEO 550 specifications](https://docs.revrobotics.com/brushless/neo/550) · [REV SPARK MAX compatibility](https://docs.revrobotics.com/brushless/spark-max/gs/wiring) · [REV NEO Vortex specifications](https://docs.revrobotics.com/brushless/neo/vortex) · [WCP Kraken X60 performance](https://docs.wcproducts.com/welcome/electronics/kraken-x60/kraken-x60-motor/overview-and-features/motor-performance)

## Smart I/O and connector exercises

The Smart I/O lab models six independent virtual port settings, nominal 3.3 V sensor supply, and logical signal and ground roles. The ideal 12-bit ADC and digital threshold examples are educational. The lab offers pull-up and pull-down because FIRST describes a post-alpha pull-up change while the WPILib hardware tutorial explains pull-down. The cavity schedule follows Limelight Cable Specifications Revision 1, page 18. Ground is cavity 1, supply is cavity 2, and signal is cavity 3. Reference the molded arrow to identify cavity 1. The virtual images are explanatory drawings.

Harness illustrations explain workmanship using representative keyed SL contacts. The exercise receiver's cavity order is fictional. It tests matching labeled signals and the documented 50579403 receptacle with the specified 22 AWG Smart I/O cable. Molex terminal 16020103 accepts 22/24 AWG. It does not grade workmanship, tool selection, conductor insulation compatibility, wire pull strength, or installation on a physical assembly.

[WPILib Digital Inputs](https://docs.wpilib.org/en/latest/docs/hardware/sensors/digital-inputs-hardware.html) · [FIRST controller hardware update](https://www.firstinspires.org/community-blog/control-system-update-first-tech-challenge-edition) · [Molex FIRST Robotics connector guides](https://www.molex.com/en-us/experience/first-robotics) · [Molex 16-02-0103 terminal specifications](https://www.molex.com/en-us/products/part-detail/0016020103) · [Limelight cable engineering drawing](https://downloads.limelightvision.io/documents/systemcore_motioncore_cable_specifications.pdf#page=18)

## Circuit workbench and diagnostic logs

The wiring graph models DC supply and return plus CAN High and Low as four independent conductor types. The connector fields document intended assembly and do not change contact resistance. The resistance entry determines the modeled extra loss. The adjustable power demand and log channels re-solve the same network used by the meter at each sample. The diagnostic log engine supplies supplemental modeled telemetry. Real Driver Station logs, packet loss, and match outcomes are outside its scope. The virtual series-current meter uses the circuit solver's conductor current magnitude without introducing burden voltage.

See [simulation model reference](../SIMULATION_MODELS.md) for the electrical solver, reliability caveats, and season checks.

The general wiring workbench stores a draft, the most recently saved project, and one snapshot per saved project name. Assessments and migration use separate browser keys. JSON import checks supported fields, unique IDs, and terminal references before loading.

## Troubleshooting assessment

A case uses the terminal-level reference circuit and fixed-seed variants for the affected load, conductor, or fault magnitude. The learner has access to terminal probes, device discovery, and simulated electrical measurements. Passing requires the correct cause, case-specific abnormal readings or snapshots, safe meter reasoning, and a repaired energized circuit. The modeled-impact case compares rest with a deterministic jolt condition that opens a single damaged conductor. It does not predict random failures or reproduce the dynamics of a physical impact.

## Wired Ethernet and vision

The bench uses Team 8029's example 10.80.29.0/24 network and a wired diagnostic laptop. Each port accepts one cable. A link requires two powered endpoints and an intact cable. The unmanaged switch and radio act as local data bridges. IPv4 tests require an active path, valid host addresses in the same /24, and unique addresses within that connected segment. The lab uses assigned sample addresses and does not negotiate leases.

PhotonVision dashboard access and robot data are separate checks. Dashboard access follows the modeled path from the laptop to the vision coprocessor. Vision data depends on reachability from the coprocessor to Systemcore and a matching configured server address. The diagnostic cases grade fault evidence, restored connectivity, and repeated checks. Radio AUX data links assume passive PoE is disabled. Supply readouts are idealized virtual rails. Radio configuration, competition field services, DHCP, routing, PoE electronics, and real packet traffic are outside scope.

[WPILib IP configurations](https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/ip-configurations.html) · [WPILib Systemcore networking](https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/systemcore-network-troubleshooting.html) · [Vivid Hosting VH-109 wiring](https://frc-radio.vivid-hosting.net/overview/wiring-your-radio) · [PhotonVision networking](https://docs.photonvision.org/en/latest/docs/quick-start/networking.html)
